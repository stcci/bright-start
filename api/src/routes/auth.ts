import crypto from 'node:crypto'
import { type Context, Hono } from 'hono'
import { and, asc, desc, eq, isNull, ne } from 'drizzle-orm'
import { z } from 'zod'
import { passwordResets, schools, users } from '@brightstart/db'
import { env } from '../env.ts'
import { recordAuditLog, recordLoginEvent } from '../lib/audit.ts'
import { db, ensureArchiveSchema, pool } from '../lib/db.ts'
import { sendPasswordResetOtpEmail } from '../lib/email.ts'
import { resolveAvatarUrl, resolveUserScopeLabels } from '../lib/profile.ts'
import { getClientIp } from '../lib/request.ts'
import {
  clearSessionCookie,
  getSessionUser,
  isAdminConsoleRole,
  isPortalRole,
  setSessionCookie,
} from '../lib/session.ts'
import {
  extractWorkosErrorMessage,
  extractWorkosSessionId,
  getWorkOS,
  isWorkOSConfigured,
  splitFullName,
} from '../lib/workos.ts'

export const authRoutes = new Hono()

const PASSWORD_RESET_OTP_TTL_MS = 20 * 60 * 1000 // 20 minutes
const RESET_TICKET_TTL_MS = 10 * 60 * 1000 // 10 minutes after OTP verification
const MAX_OTP_ATTEMPTS = 5

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
})

const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
})

const verifyForgotOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit verification code sent to your email.'),
})

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(200)
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/\d/, 'Password must contain a number')

const completePasswordResetSchema = z.object({
  password: strongPasswordSchema,
})

const completeOtpPasswordResetSchema = z.object({
  resetTicket: z.string().min(16).max(1024),
  password: strongPasswordSchema,
})

function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

function hashOtpCode(userId: string, code: string): string {
  return crypto.createHash('sha256').update(`otp:${userId}:${code}`).digest('hex')
}

function generateSixDigitOtp(): string {
  return crypto.randomInt(100000, 1000000).toString()
}

interface ResetTicketPayload {
  resetId: string
  userId: string
  scope: AuthScope
  exp: number
}

function signResetTicket(payload: ResetTicketPayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = crypto
    .createHmac('sha256', env.sessionSecret)
    .update(`reset_ticket:${body}`)
    .digest('base64url')
  return `${body}.${sig}`
}

function verifyResetTicket(ticket: string, expectedScope: AuthScope): ResetTicketPayload | null {
  const parts = ticket.split('.')
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null

  const expectedSig = crypto
    .createHmac('sha256', env.sessionSecret)
    .update(`reset_ticket:${parts[0]}`)
    .digest()
  let providedSig: Buffer
  try {
    providedSig = Buffer.from(parts[1], 'base64url')
  } catch {
    return null
  }
  if (
    providedSig.length !== expectedSig.length ||
    !crypto.timingSafeEqual(providedSig, expectedSig)
  ) {
    return null
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(parts[0], 'base64url').toString('utf8'),
    ) as Partial<ResetTicketPayload>
    if (
      typeof parsed.resetId !== 'string' ||
      typeof parsed.userId !== 'string' ||
      parsed.scope !== expectedScope ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null
    }
    return {
      resetId: parsed.resetId,
      userId: parsed.userId,
      scope: parsed.scope,
      exp: parsed.exp,
    }
  } catch {
    return null
  }
}

function parseDeviceSummary(userAgent: string | undefined): string | null {
  if (!userAgent?.trim()) return null
  let browser = 'Web browser'
  const edgeMatch = userAgent.match(/Edg\/(\d+)/)
  const chromeMatch = userAgent.match(/Chrome\/(\d+)/)
  const firefoxMatch = userAgent.match(/Firefox\/(\d+)/)
  const safariMatch = userAgent.match(/Version\/(\d+).*Safari\//)

  if (edgeMatch) browser = `Edge ${edgeMatch[1]}`
  else if (chromeMatch) browser = `Chrome ${chromeMatch[1]}`
  else if (firefoxMatch) browser = `Firefox ${firefoxMatch[1]}`
  else if (safariMatch) browser = `Safari ${safariMatch[1]}`

  let os = ''
  if (/iPhone|iPad/i.test(userAgent)) os = 'iOS'
  else if (/Android/i.test(userAgent)) os = 'Android'
  else if (/Windows/i.test(userAgent)) os = 'Windows'
  else if (/Macintosh|Mac OS X/i.test(userAgent)) os = 'macOS'
  else if (/Linux/i.test(userAgent)) os = 'Linux'

  return os ? `${browser} on ${os}` : browser
}

function parseLocationSummary(c: Context): string | null {
  const city = c.req.header('cf-ipcity')?.trim()
  const region = c.req.header('cf-region')?.trim()
  const country = c.req.header('cf-ipcountry')?.trim()
  const parts = [city, region, country].filter(
    (part): part is string => Boolean(part && part.toUpperCase() !== 'XX'),
  )
  return parts.length > 0 ? parts.join(', ') : null
}

let ensurePasswordResetsPromise: Promise<void> | null = null

function ensurePasswordResetsTable(): Promise<void> {
  if (!ensurePasswordResetsPromise) {
    ensurePasswordResetsPromise = pool
      .query(`
        CREATE TABLE IF NOT EXISTS "identity"."password_resets" (
          "id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
          "user_id" uuid NOT NULL,
          "email" text NOT NULL,
          "token_hash" text NOT NULL,
          "target_portal" text NOT NULL,
          "failed_attempts" integer DEFAULT 0 NOT NULL,
          "expires_at" timestamp with time zone NOT NULL,
          "used_at" timestamp with time zone,
          "revoked_at" timestamp with time zone,
          "created_at" timestamp with time zone DEFAULT now() NOT NULL,
          CONSTRAINT "password_resets_token_hash_unique" UNIQUE("token_hash"),
          CONSTRAINT "password_resets_email_chk" CHECK (char_length("identity"."password_resets"."email") BETWEEN 1 AND 254 AND "identity"."password_resets"."email" = lower("identity"."password_resets"."email")),
          CONSTRAINT "password_resets_target_portal_chk" CHECK ("identity"."password_resets"."target_portal" IN ('admin', 'portal')),
          CONSTRAINT "password_resets_expiry_chk" CHECK ("identity"."password_resets"."expires_at" > "identity"."password_resets"."created_at")
        );
        ALTER TABLE "identity"."password_resets" ADD COLUMN IF NOT EXISTS "failed_attempts" integer DEFAULT 0 NOT NULL;
        DO $$ BEGIN
          ALTER TABLE "identity"."password_resets" ADD CONSTRAINT "password_resets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;
        EXCEPTION
          WHEN duplicate_object THEN null;
        END $$;
        DO $$ BEGIN
          ALTER TABLE "identity"."password_resets" ADD CONSTRAINT "password_resets_attempts_chk" CHECK ("identity"."password_resets"."failed_attempts" >= 0);
        EXCEPTION
          WHEN duplicate_object THEN null;
        END $$;
        CREATE INDEX IF NOT EXISTS "idx_password_resets_user_active" ON "identity"."password_resets" USING btree ("user_id") WHERE "identity"."password_resets"."used_at" IS NULL AND "identity"."password_resets"."revoked_at" IS NULL;
        CREATE INDEX IF NOT EXISTS "idx_password_resets_pending_expiry" ON "identity"."password_resets" USING btree ("expires_at") WHERE "identity"."password_resets"."used_at" IS NULL AND "identity"."password_resets"."revoked_at" IS NULL;
      `)
      .then(() => undefined)
      .catch((err) => {
        ensurePasswordResetsPromise = null
        throw err
      })
  }
  return ensurePasswordResetsPromise
}

type AuthScope = 'admin' | 'portal'

function isRoleAllowedInScope(role: typeof users.$inferSelect.role, scope: AuthScope): boolean {
  return scope === 'admin' ? isAdminConsoleRole(role) : isPortalRole(role)
}

function getScopeRejectionMessage(scope: AuthScope): string {
  return scope === 'admin'
    ? 'Only administrators can sign in to the Admin Console.'
    : 'Administrator accounts sign in through the Admin Console.'
}

function getUnprovisionedMessage(scope: AuthScope): string {
  return scope === 'admin'
    ? 'Your account does not have Admin Console access yet. Ask an administrator to add your account.'
    : 'Your educator or coordinator account is not provisioned yet. Ask your STCCI administrator to add your account.'
}

async function formatSessionUserResponse(userRow: {
  id: string
  fullName: string
  email: string
  role: typeof users.$inferSelect.role
  districtId: string | null
  schoolId: string | null
  avatarMediaAssetId: string | null
}) {
  const [avatarUrl, scopeLabels] = await Promise.all([
    resolveAvatarUrl(userRow.avatarMediaAssetId),
    resolveUserScopeLabels(userRow.districtId, userRow.schoolId),
  ])

  return {
    id: userRow.id,
    name: userRow.fullName,
    email: userRow.email,
    role: userRow.role,
    districtId: userRow.districtId,
    districtName: scopeLabels.districtName,
    districtShortName: scopeLabels.districtShortName,
    schoolId: userRow.schoolId,
    schoolName: scopeLabels.schoolName,
    schoolCommunity: scopeLabels.schoolCommunity,
    avatarUrl,
  }
}

async function handleGetMe(c: Context, scope: AuthScope) {
  const user = await getSessionUser(c)
  if (!user || !isRoleAllowedInScope(user.role, scope)) {
    return c.json({ success: false }, 200)
  }

  const formatted = await formatSessionUserResponse({
    id: user.id,
    fullName: user.name,
    email: user.email,
    role: user.role,
    districtId: user.districtId,
    schoolId: user.schoolId,
    avatarMediaAssetId: user.avatarMediaAssetId,
  })

  return c.json({ success: true, user: formatted })
}

async function handlePasswordLogin(c: Context, scope: AuthScope) {
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = loginSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: 'Valid email address and password are required.' }, 400)
  }

  await ensureArchiveSchema()

  const { email, password } = parsed.data
  const ip = getClientIp(c)
  const userAgent = c.req.header('user-agent') ?? undefined

  if (isWorkOSConfigured()) {
    try {
      const workos = getWorkOS()
      const authResult = await workos.userManagement.authenticateWithPassword({
        clientId: env.workosClientId,
        email,
        password,
        ipAddress: ip ?? undefined,
        userAgent,
      })

      const workosUser = authResult.user
      const workosSessionId = extractWorkosSessionId(authResult.accessToken)
      const normalizedEmail = workosUser.email.toLowerCase().trim()

      let [userRow] = await db
        .select()
        .from(users)
        .where(eq(users.workosId, workosUser.id))
        .limit(1)

      if (!userRow) {
        ;[userRow] = await db
          .select()
          .from(users)
          .where(eq(users.email, normalizedEmail))
          .limit(1)
      }

      if (!userRow) {
        return c.json({ error: getUnprovisionedMessage(scope) }, 403)
      }

      if (!userRow.isActive || userRow.archivedAt !== null) {
        return c.json(
          {
            error:
              userRow.archivedAt !== null
                ? 'This account has been archived.'
                : 'This account has been deactivated.',
          },
          403,
        )
      }

      if (!isRoleAllowedInScope(userRow.role, scope)) {
        return c.json({ error: getScopeRejectionMessage(scope) }, 403)
      }

      if (userRow.workosId !== workosUser.id || userRow.email !== normalizedEmail) {
        const [updated] = await db
          .update(users)
          .set({
            workosId: workosUser.id,
            email: normalizedEmail,
            updatedAt: new Date(),
          })
          .where(eq(users.id, userRow.id))
          .returning()
        if (updated) userRow = updated
      }

      setSessionCookie(c, userRow.id, workosSessionId)
      await recordLoginEvent({
        userId: userRow.id,
        districtId: userRow.districtId,
        role: userRow.role,
        ipAddress: ip,
      })

      return c.json({
        success: true,
        user: await formatSessionUserResponse(userRow),
      })
    } catch (err) {
      console.warn('[WorkOS password auth failed]', err instanceof Error ? err.message : err)
      return c.json({ error: 'Invalid email address or password.' }, 401)
    }
  }

  // Fallback for offline local development when WorkOS keys are not set in .env
  if (!env.allowDevAuth) {
    return c.json({ error: 'Authentication service is not configured.' }, 503)
  }

  let [userRow] = await db.select().from(users).where(eq(users.email, email)).limit(1)

  if (!userRow) {
    const derivedName =
      email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .slice(0, 70) || (scope === 'admin' ? 'BrightStart Admin' : 'BrightStart Educator')

    const workosId = `user_dev_${crypto.createHash('sha256').update(email).digest('hex').slice(0, 24)}`

    if (scope === 'admin') {
      const [created] = await db
        .insert(users)
        .values({
          workosId,
          email,
          fullName: derivedName,
          role: 'admin',
          isActive: true,
        })
        .returning()
      userRow = created
    } else {
      const [firstSchool] = await db
        .select({ id: schools.id, districtId: schools.districtId })
        .from(schools)
        .orderBy(asc(schools.sortOrder))
        .limit(1)
      if (!firstSchool) {
        return c.json({ error: 'No partner school is available for dev sign-in.' }, 503)
      }
      const [created] = await db
        .insert(users)
        .values({
          workosId,
          email,
          fullName: derivedName,
          role: 'teacher',
          districtId: firstSchool.districtId,
          schoolId: firstSchool.id,
          isActive: true,
        })
        .returning()
      userRow = created
    }
  }

  if (!userRow.isActive || userRow.archivedAt !== null) {
    return c.json(
      {
        error:
          userRow.archivedAt !== null
            ? 'This account has been archived.'
            : 'This account has been deactivated.',
      },
      403,
    )
  }

  if (!isRoleAllowedInScope(userRow.role, scope)) {
    return c.json({ error: getScopeRejectionMessage(scope) }, 403)
  }

  setSessionCookie(c, userRow.id)
  await recordLoginEvent({
    userId: userRow.id,
    districtId: userRow.districtId,
    role: userRow.role,
    ipAddress: ip,
  })

  return c.json({
    success: true,
    user: await formatSessionUserResponse(userRow),
  })
}

async function applyNewPasswordInWorkos(
  userRow: typeof users.$inferSelect,
  password: string,
): Promise<{ ok: true; workosId: string } | { ok: false; status: 400 | 503; error: string }> {
  let workosId = userRow.workosId

  if (isWorkOSConfigured()) {
    try {
      const workos = getWorkOS()
      const existingList = await workos.userManagement.listUsers({ email: userRow.email })
      const existingWorkos = existingList.data[0]

      if (existingWorkos) {
        const updated = await workos.userManagement.updateUser({
          userId: existingWorkos.id,
          password,
          emailVerified: true,
        })
        workosId = updated.id
      } else {
        const { firstName, lastName } = splitFullName(userRow.fullName)
        const created = await workos.userManagement.createUser({
          email: userRow.email,
          password,
          firstName,
          lastName,
          emailVerified: true,
        })
        workosId = created.id
      }
      return { ok: true, workosId }
    } catch (err) {
      return {
        ok: false,
        status: 400,
        error: extractWorkosErrorMessage(err, 'Unable to update your password.'),
      }
    }
  }

  if (!env.allowDevAuth) {
    return {
      ok: false,
      status: 503,
      error: 'Authentication service is not configured.',
    }
  }

  return { ok: true, workosId }
}

async function finalizePasswordResetRecord(params: {
  resetId: string
  targetPortal: string
  userRow: typeof users.$inferSelect
  workosId: string
}) {
  const now = new Date()

  if (params.workosId !== params.userRow.workosId) {
    await db
      .update(users)
      .set({ workosId: params.workosId, updatedAt: now })
      .where(eq(users.id, params.userRow.id))
  }

  await db
    .update(passwordResets)
    .set({ usedAt: now })
    .where(eq(passwordResets.id, params.resetId))

  await db
    .update(passwordResets)
    .set({ revokedAt: now })
    .where(
      and(
        eq(passwordResets.userId, params.userRow.id),
        ne(passwordResets.id, params.resetId),
        isNull(passwordResets.usedAt),
        isNull(passwordResets.revokedAt),
      ),
    )

  await recordAuditLog({
    actorId: params.userRow.id,
    actorRole: params.userRow.role,
    action: 'identity.password_reset_completed',
    entitySchema: 'identity',
    entityTable: 'users',
    entityId: params.userRow.id,
    metadata: { email: params.userRow.email, targetPortal: params.targetPortal },
  })
}

async function handleForgotPassword(c: Context, scope: AuthScope) {
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = forgotPasswordSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: 'Please enter a valid email address.' }, 400)
  }

  const normalizedEmail = parsed.data.email

  try {
    await Promise.all([ensurePasswordResetsTable(), ensureArchiveSchema()])

    const [userRow] = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1)

    if (
      userRow &&
      userRow.isActive &&
      userRow.archivedAt === null &&
      isRoleAllowedInScope(userRow.role, scope)
    ) {
      const now = new Date()
      const expiresAt = new Date(now.getTime() + PASSWORD_RESET_OTP_TTL_MS)
      const otpCode = generateSixDigitOtp()
      const tokenHash = hashOtpCode(userRow.id, otpCode)

      await db
        .update(passwordResets)
        .set({ revokedAt: now })
        .where(
          and(
            eq(passwordResets.userId, userRow.id),
            isNull(passwordResets.usedAt),
            isNull(passwordResets.revokedAt),
          ),
        )

      const [createdReset] = await db
        .insert(passwordResets)
        .values({
          userId: userRow.id,
          email: userRow.email,
          tokenHash,
          targetPortal: scope,
          expiresAt,
        })
        .returning({ id: passwordResets.id })

      await sendPasswordResetOtpEmail({
        toEmail: userRow.email,
        fullName: userRow.fullName,
        code: otpCode,
        expiresAtIso: expiresAt.toISOString(),
        targetPortal: scope,
        requestedAtIso: now.toISOString(),
        deviceSummary: parseDeviceSummary(c.req.header('user-agent')),
        locationSummary: parseLocationSummary(c),
      })

      await recordAuditLog({
        actorId: userRow.id,
        actorRole: userRow.role,
        action: 'identity.password_reset_requested',
        entitySchema: 'identity',
        entityTable: 'password_resets',
        entityId: createdReset.id,
        metadata: { targetPortal: scope, method: 'otp' },
      })
    }
  } catch (err) {
    // Log diagnostics internally while keeping the HTTP response neutral
    console.error('[Password reset OTP request failed]', err instanceof Error ? err.message : err)
  }

  return c.json({ success: true })
}

async function handleVerifyForgotOtp(c: Context, scope: AuthScope) {
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = verifyForgotOtpSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? 'Enter a valid 6-digit verification code.' },
      400,
    )
  }

  await Promise.all([ensurePasswordResetsTable(), ensureArchiveSchema()])

  const { email, code } = parsed.data
  const [userRow] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1)

  if (
    !userRow ||
    !userRow.isActive ||
    userRow.archivedAt !== null ||
    !isRoleAllowedInScope(userRow.role, scope)
  ) {
    return c.json({ error: 'Invalid or expired verification code. Request a new code.' }, 400)
  }

  const [activeReset] = await db
    .select()
    .from(passwordResets)
    .where(
      and(
        eq(passwordResets.userId, userRow.id),
        eq(passwordResets.targetPortal, scope),
        isNull(passwordResets.usedAt),
        isNull(passwordResets.revokedAt),
      ),
    )
    .orderBy(desc(passwordResets.createdAt))
    .limit(1)

  if (!activeReset || activeReset.expiresAt.getTime() <= Date.now()) {
    return c.json(
      { error: 'This verification code has expired. Request a new verification code.' },
      400,
    )
  }

  if (activeReset.failedAttempts >= MAX_OTP_ATTEMPTS) {
    return c.json(
      { error: 'Too many incorrect attempts. Please request a new verification code.' },
      429,
    )
  }

  const expectedHash = hashOtpCode(userRow.id, code)
  const matches = crypto.timingSafeEqual(
    Buffer.from(activeReset.tokenHash, 'utf8'),
    Buffer.from(expectedHash, 'utf8'),
  )

  if (!matches) {
    const nextAttempts = activeReset.failedAttempts + 1
    await db
      .update(passwordResets)
      .set({
        failedAttempts: nextAttempts,
        ...(nextAttempts >= MAX_OTP_ATTEMPTS ? { revokedAt: new Date() } : {}),
      })
      .where(eq(passwordResets.id, activeReset.id))

    const remaining = MAX_OTP_ATTEMPTS - nextAttempts
    if (remaining <= 0) {
      return c.json(
        { error: 'Too many incorrect attempts. Please request a new verification code.' },
        429,
      )
    }

    return c.json(
      {
        error: `Incorrect verification code. ${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} remaining.`,
      },
      400,
    )
  }

  const resetTicket = signResetTicket({
    resetId: activeReset.id,
    userId: userRow.id,
    scope,
    exp: Math.min(Date.now() + RESET_TICKET_TTL_MS, activeReset.expiresAt.getTime()),
  })

  return c.json({
    ok: true,
    resetTicket,
    email: userRow.email,
    fullName: userRow.fullName,
    expiresAt: activeReset.expiresAt.toISOString(),
  })
}

async function handleCompleteForgotOtp(c: Context, scope: AuthScope) {
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = completeOtpPasswordResetSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json(
      {
        error: parsed.error.issues[0]?.message ?? 'Password does not meet security requirements.',
      },
      400,
    )
  }

  const ticket = verifyResetTicket(parsed.data.resetTicket, scope)
  if (!ticket) {
    return c.json(
      { error: 'Your verification session expired. Please request a new code.' },
      400,
    )
  }

  await ensurePasswordResetsTable()

  const [resetRow] = await db
    .select()
    .from(passwordResets)
    .where(eq(passwordResets.id, ticket.resetId))
    .limit(1)

  if (
    !resetRow ||
    resetRow.revokedAt ||
    resetRow.usedAt ||
    resetRow.expiresAt.getTime() <= Date.now()
  ) {
    return c.json(
      { error: 'This verification code is no longer valid. Please request a new code.' },
      410,
    )
  }

  const [userRow] = await db
    .select()
    .from(users)
    .where(eq(users.id, ticket.userId))
    .limit(1)

  if (
    !userRow ||
    !userRow.isActive ||
    userRow.archivedAt !== null ||
    !isRoleAllowedInScope(userRow.role, scope)
  ) {
    return c.json({ error: 'This account is no longer active.' }, 410)
  }

  const workosResult = await applyNewPasswordInWorkos(userRow, parsed.data.password)
  if (!workosResult.ok) {
    return c.json({ error: workosResult.error }, workosResult.status)
  }

  await finalizePasswordResetRecord({
    resetId: resetRow.id,
    targetPortal: scope,
    userRow,
    workosId: workosResult.workosId,
  })

  return c.json({
    ok: true,
    email: userRow.email,
    targetPortal: scope,
  })
}

type ValidPasswordResetResult =
  | {
      ok: true
      reset: typeof passwordResets.$inferSelect
      user: typeof users.$inferSelect
    }
  | {
      ok: false
      status: 404 | 410
      error: string
      errorCode: string
    }

async function loadValidPasswordReset(rawToken: string): Promise<ValidPasswordResetResult> {
  if (!rawToken || rawToken.length < 16) {
    return {
      ok: false,
      status: 404,
      error: 'This password reset link is invalid.',
      errorCode: 'password_reset_invalid',
    }
  }

  await ensurePasswordResetsTable()

  const [reset] = await db
    .select()
    .from(passwordResets)
    .where(eq(passwordResets.tokenHash, hashResetToken(rawToken)))
    .limit(1)

  if (!reset) {
    return {
      ok: false,
      status: 404,
      error: 'This password reset link is invalid.',
      errorCode: 'password_reset_invalid',
    }
  }
  if (reset.revokedAt) {
    return {
      ok: false,
      status: 410,
      error: 'A newer verification code was issued. Please check your latest email.',
      errorCode: 'password_reset_revoked',
    }
  }
  if (reset.usedAt) {
    return {
      ok: false,
      status: 410,
      error: 'This password reset has already been completed.',
      errorCode: 'password_reset_used',
    }
  }
  if (reset.expiresAt.getTime() <= Date.now()) {
    return {
      ok: false,
      status: 410,
      error: 'This password reset link has expired. Request a new code from the sign-in screen.',
      errorCode: 'password_reset_expired',
    }
  }

  const [userRow] = await db
    .select()
    .from(users)
    .where(eq(users.id, reset.userId))
    .limit(1)

  if (!userRow || !userRow.isActive || userRow.archivedAt !== null) {
    return {
      ok: false,
      status: 410,
      error: 'This account is no longer active.',
      errorCode: 'account_inactive',
    }
  }

  return { ok: true, reset, user: userRow }
}

authRoutes.get('/password-resets/:token', async (c) => {
  const result = await loadValidPasswordReset(c.req.param('token'))
  if (!result.ok) {
    return c.json({ error: result.error, errorCode: result.errorCode }, result.status)
  }

  return c.json({
    ok: true,
    reset: {
      email: result.user.email,
      fullName: result.user.fullName,
      targetPortal: result.reset.targetPortal === 'admin' ? 'admin' : 'portal',
      expiresAt: result.reset.expiresAt.toISOString(),
    },
  })
})

authRoutes.post('/password-resets/:token/complete', async (c) => {
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = completePasswordResetSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json(
      {
        error: parsed.error.issues[0]?.message ?? 'Password does not meet security requirements.',
        errorCode: 'validation_failed',
      },
      400,
    )
  }

  const result = await loadValidPasswordReset(c.req.param('token'))
  if (!result.ok) {
    return c.json({ error: result.error, errorCode: result.errorCode }, result.status)
  }

  const { reset, user: userRow } = result
  const workosResult = await applyNewPasswordInWorkos(userRow, parsed.data.password)
  if (!workosResult.ok) {
    return c.json(
      { error: workosResult.error, errorCode: 'auth_provider_error' },
      workosResult.status,
    )
  }

  await finalizePasswordResetRecord({
    resetId: reset.id,
    targetPortal: reset.targetPortal,
    userRow,
    workosId: workosResult.workosId,
  })

  return c.json({
    ok: true,
    email: userRow.email,
    targetPortal: reset.targetPortal === 'admin' ? 'admin' : 'portal',
  })
})

// — Admin Console auth endpoints —
authRoutes.get('/admin/me', (c) => handleGetMe(c, 'admin'))
authRoutes.post('/admin/login', (c) => handlePasswordLogin(c, 'admin'))
authRoutes.post('/admin/forgot-password', (c) => handleForgotPassword(c, 'admin'))
authRoutes.post('/admin/forgot-password/verify-otp', (c) => handleVerifyForgotOtp(c, 'admin'))
authRoutes.post('/admin/forgot-password/complete', (c) => handleCompleteForgotOtp(c, 'admin'))
authRoutes.post('/admin/logout', (c) => {
  clearSessionCookie(c)
  return c.json({ success: true })
})

// — Non-Admin Portal auth endpoints —
authRoutes.get('/portal/me', (c) => handleGetMe(c, 'portal'))
authRoutes.post('/portal/login', (c) => handlePasswordLogin(c, 'portal'))
authRoutes.post('/portal/forgot-password', (c) => handleForgotPassword(c, 'portal'))
authRoutes.post('/portal/forgot-password/verify-otp', (c) => handleVerifyForgotOtp(c, 'portal'))
authRoutes.post('/portal/forgot-password/complete', (c) => handleCompleteForgotOtp(c, 'portal'))
authRoutes.post('/portal/logout', (c) => {
  clearSessionCookie(c)
  return c.json({ success: true })
})
