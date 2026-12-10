import crypto from 'node:crypto'
import { type Context, Hono } from 'hono'
import { and, asc, eq, isNull, ne } from 'drizzle-orm'
import { z } from 'zod'
import { passwordResets, schools, users } from '@brightstart/db'
import { env } from '../env.ts'
import { recordAuditLog, recordLoginEvent } from '../lib/audit.ts'
import { db, pool } from '../lib/db.ts'
import { sendPasswordResetEmail } from '../lib/email.ts'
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

const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000 // 30 minutes

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
})

const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
})

const completePasswordResetSchema = z.object({
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(200)
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/\d/, 'Password must contain a number'),
})

function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

function buildResetUrl(scope: AuthScope, rawToken: string): string {
  const base = (scope === 'admin' ? env.adminAppUrl : env.portalAppUrl).replace(/\/+$/, '')
  return `${base}/reset-password/${encodeURIComponent(rawToken)}`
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
          "expires_at" timestamp with time zone NOT NULL,
          "used_at" timestamp with time zone,
          "revoked_at" timestamp with time zone,
          "created_at" timestamp with time zone DEFAULT now() NOT NULL,
          CONSTRAINT "password_resets_token_hash_unique" UNIQUE("token_hash"),
          CONSTRAINT "password_resets_email_chk" CHECK (char_length("identity"."password_resets"."email") BETWEEN 1 AND 254 AND "identity"."password_resets"."email" = lower("identity"."password_resets"."email")),
          CONSTRAINT "password_resets_target_portal_chk" CHECK ("identity"."password_resets"."target_portal" IN ('admin', 'portal')),
          CONSTRAINT "password_resets_expiry_chk" CHECK ("identity"."password_resets"."expires_at" > "identity"."password_resets"."created_at")
        );
        DO $$ BEGIN
          ALTER TABLE "identity"."password_resets" ADD CONSTRAINT "password_resets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;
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

      if (!userRow.isActive) {
        return c.json({ error: 'This account has been deactivated.' }, 403)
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

  if (!userRow.isActive) {
    return c.json({ error: 'This account has been deactivated.' }, 403)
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

async function handleForgotPassword(c: Context, scope: AuthScope) {
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = forgotPasswordSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: 'Please enter a valid email address.' }, 400)
  }

  const normalizedEmail = parsed.data.email

  try {
    await ensurePasswordResetsTable()

    const [userRow] = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1)

    if (userRow && userRow.isActive && isRoleAllowedInScope(userRow.role, scope)) {
      const now = new Date()
      const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TTL_MS)
      const rawToken = crypto.randomBytes(32).toString('base64url')
      const tokenHash = hashResetToken(rawToken)
      const resetUrl = buildResetUrl(scope, rawToken)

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

      await sendPasswordResetEmail({
        toEmail: userRow.email,
        fullName: userRow.fullName,
        resetUrl,
        expiresAtIso: expiresAt.toISOString(),
        targetPortal: scope,
      })

      await recordAuditLog({
        actorId: userRow.id,
        actorRole: userRow.role,
        action: 'identity.password_reset_requested',
        entitySchema: 'identity',
        entityTable: 'password_resets',
        entityId: createdReset.id,
        metadata: { targetPortal: scope },
      })
    }
  } catch (err) {
    // Log diagnostics internally while keeping the HTTP response neutral
    console.error('[Password reset request failed]', err instanceof Error ? err.message : err)
  }

  return c.json({ success: true })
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
      error: 'A newer password reset link was issued. Please use the latest email sent to you.',
      errorCode: 'password_reset_revoked',
    }
  }
  if (reset.usedAt) {
    return {
      ok: false,
      status: 410,
      error: 'This password reset link has already been used.',
      errorCode: 'password_reset_used',
    }
  }
  if (reset.expiresAt.getTime() <= Date.now()) {
    return {
      ok: false,
      status: 410,
      error: 'This password reset link has expired. Request a new one from the sign-in screen.',
      errorCode: 'password_reset_expired',
    }
  }

  const [userRow] = await db
    .select()
    .from(users)
    .where(eq(users.id, reset.userId))
    .limit(1)

  if (!userRow || !userRow.isActive) {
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
  const { password } = parsed.data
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
    } catch (err) {
      return c.json(
        {
          error: extractWorkosErrorMessage(err, 'Unable to update your password.'),
          errorCode: 'auth_provider_error',
        },
        400,
      )
    }
  } else if (!env.allowDevAuth) {
    return c.json({ error: 'Authentication service is not configured.' }, 503)
  }

  const now = new Date()

  if (workosId !== userRow.workosId) {
    await db
      .update(users)
      .set({ workosId, updatedAt: now })
      .where(eq(users.id, userRow.id))
  }

  await db
    .update(passwordResets)
    .set({ usedAt: now })
    .where(eq(passwordResets.id, reset.id))

  await db
    .update(passwordResets)
    .set({ revokedAt: now })
    .where(
      and(
        eq(passwordResets.userId, userRow.id),
        ne(passwordResets.id, reset.id),
        isNull(passwordResets.usedAt),
        isNull(passwordResets.revokedAt),
      ),
    )

  await recordAuditLog({
    actorId: userRow.id,
    actorRole: userRow.role,
    action: 'identity.password_reset_completed',
    entitySchema: 'identity',
    entityTable: 'users',
    entityId: userRow.id,
    metadata: { email: userRow.email, targetPortal: reset.targetPortal },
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
authRoutes.post('/admin/logout', (c) => {
  clearSessionCookie(c)
  return c.json({ success: true })
})

// — Non-Admin Portal auth endpoints —
authRoutes.get('/portal/me', (c) => handleGetMe(c, 'portal'))
authRoutes.post('/portal/login', (c) => handlePasswordLogin(c, 'portal'))
authRoutes.post('/portal/forgot-password', (c) => handleForgotPassword(c, 'portal'))
authRoutes.post('/portal/logout', (c) => {
  clearSessionCookie(c)
  return c.json({ success: true })
})
