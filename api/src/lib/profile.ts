import crypto from 'node:crypto'
import { desc, eq, sql } from 'drizzle-orm'
import {
  auditLogs,
  districts,
  loginEvents,
  profileMedia,
  schools,
  users,
} from '@brightstart/db'
import { env } from '../env.ts'
import { recordAuditLog } from './audit.ts'
import { db } from './db.ts'
import {
  PRIVATE_AVATAR_CACHE_CONTROL,
  deleteObject,
  getSignedProfileObjectUrl,
  uploadObject,
} from './s3.ts'
import type { SessionUser, UserRole } from './session.ts'
import {
  extractWorkosErrorMessage,
  getWorkOS,
  isRealWorkosUserId,
  isWorkOSConfigured,
  splitFullName,
} from './workos.ts'

export const ALLOWED_AVATAR_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp'])
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024

export function extractPgCode(err: unknown): string | null {
  if (!err || typeof err !== 'object') return null
  if ('code' in err && typeof err.code === 'string') return err.code
  if ('cause' in err) return extractPgCode(err.cause)
  return null
}

export function extForMime(mime: string, fallbackName: string): string {
  if (mime === 'image/jpeg') return 'jpg'
  if (mime === 'image/png') return 'png'
  if (mime === 'image/webp') return 'webp'
  if (mime === 'image/gif') return 'gif'
  if (mime === 'video/mp4') return 'mp4'
  if (mime === 'video/webm') return 'webm'
  const dot = fallbackName.lastIndexOf('.')
  if (dot >= 0) {
    const ext = fallbackName
      .slice(dot + 1)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
    if (ext && ext.length <= 6) return ext
  }
  return 'bin'
}

export async function resolveAvatarUrl(avatarMediaAssetId: string | null): Promise<string | null> {
  if (!avatarMediaAssetId) return null
  const [asset] = await db
    .select()
    .from(profileMedia)
    .where(eq(profileMedia.id, avatarMediaAssetId))
    .limit(1)
  if (!asset || asset.status !== 'ready') return null
  return getSignedProfileObjectUrl(asset.objectKey).catch(() => null)
}

export async function resolveUserScopeLabels(
  districtId: string | null,
  schoolId: string | null,
): Promise<{
  districtName: string | null
  districtShortName: string | null
  schoolName: string | null
  schoolCommunity: string | null
}> {
  const [districtRow, schoolRow] = await Promise.all([
    districtId
      ? db
          .select({ name: districts.name, shortName: districts.shortName })
          .from(districts)
          .where(eq(districts.id, districtId))
          .limit(1)
          .then((rows) => rows[0] ?? null)
      : Promise.resolve(null),
    schoolId
      ? db
          .select({ name: schools.name, community: schools.community })
          .from(schools)
          .where(eq(schools.id, schoolId))
          .limit(1)
          .then((rows) => rows[0] ?? null)
      : Promise.resolve(null),
  ])

  return {
    districtName: districtRow?.name ?? null,
    districtShortName: districtRow?.shortName ?? null,
    schoolName: schoolRow?.name ?? null,
    schoolCommunity: schoolRow?.community ?? null,
  }
}

export async function buildUserProfilePayload(userId: string) {
  const [userRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1)
  if (!userRow) return null

  const [avatarUrl, scopeLabels, recentLogins, loginCountRows, auditCountRows] = await Promise.all([
    resolveAvatarUrl(userRow.avatarMediaAssetId),
    resolveUserScopeLabels(userRow.districtId, userRow.schoolId),
    db
      .select({
        id: loginEvents.id,
        ipAddress: loginEvents.ipAddress,
        loggedInAt: loginEvents.loggedInAt,
      })
      .from(loginEvents)
      .where(eq(loginEvents.userId, userId))
      .orderBy(desc(loginEvents.loggedInAt))
      .limit(5),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(loginEvents)
      .where(eq(loginEvents.userId, userId)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(auditLogs)
      .where(eq(auditLogs.actorId, userId)),
  ])

  const authProvider =
    userRow.workosId.startsWith('user_dev_') || userRow.workosId.startsWith('user_prov_')
      ? ('dev_bypass' as const)
      : ('workos' as const)

  return {
    id: userRow.id,
    name: userRow.fullName,
    email: userRow.email,
    phone: userRow.phone,
    role: userRow.role,
    isActive: userRow.isActive,
    districtId: userRow.districtId,
    districtName: scopeLabels.districtName,
    districtShortName: scopeLabels.districtShortName,
    schoolId: userRow.schoolId,
    schoolName: scopeLabels.schoolName,
    schoolCommunity: scopeLabels.schoolCommunity,
    avatarUrl,
    authProvider,
    createdAt: userRow.createdAt.toISOString(),
    updatedAt: userRow.updatedAt.toISOString(),
    stats: {
      totalLogins: loginCountRows[0]?.count ?? 0,
      actionsRecorded: auditCountRows[0]?.count ?? 0,
    },
    recentLogins: recentLogins.map((r) => ({
      id: r.id,
      ipAddress: r.ipAddress ?? null,
      loggedInAt: r.loggedInAt.toISOString(),
    })),
  }
}

export async function updateUserProfileRecord(params: {
  userId: string
  actorRole: UserRole
  fullName: string
  phone?: string | null
}) {
  const [existing] = await db
    .select({ workosId: users.workosId })
    .from(users)
    .where(eq(users.id, params.userId))
    .limit(1)

  await db
    .update(users)
    .set({
      fullName: params.fullName,
      phone: params.phone?.trim() || null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, params.userId))

  if (existing && isWorkOSConfigured() && isRealWorkosUserId(existing.workosId)) {
    const workos = getWorkOS()
    const { firstName, lastName } = splitFullName(params.fullName)
    await workos.userManagement
      .updateUser({ userId: existing.workosId, firstName, lastName })
      .catch(() => {})
  }

  await recordAuditLog({
    actorId: params.userId,
    actorRole: params.actorRole,
    action: 'identity.profile_updated',
    entitySchema: 'identity',
    entityTable: 'users',
    entityId: params.userId,
    metadata: { fullName: params.fullName },
  })

  return buildUserProfilePayload(params.userId)
}

export async function changeUserPasswordRecord(params: {
  userId: string
  actorRole: UserRole
  currentPassword: string
  newPassword: string
}): Promise<{ ok: true } | { ok: false; status: 400 | 404 | 503; error: string }> {
  if (!isWorkOSConfigured()) {
    return {
      ok: false,
      status: 503,
      error: 'Password changes require the authentication service to be configured.',
    }
  }

  const [userRow] = await db.select().from(users).where(eq(users.id, params.userId)).limit(1)
  if (!userRow) {
    return { ok: false, status: 404, error: 'Account not found' }
  }

  const workos = getWorkOS()

  if (isRealWorkosUserId(userRow.workosId)) {
    try {
      await workos.userManagement.authenticateWithPassword({
        clientId: env.workosClientId,
        email: userRow.email,
        password: params.currentPassword,
      })
    } catch {
      return { ok: false, status: 400, error: 'Your current password is incorrect.' }
    }

    try {
      await workos.userManagement.updateUser({
        userId: userRow.workosId,
        password: params.newPassword,
      })
    } catch (err) {
      return {
        ok: false,
        status: 400,
        error: extractWorkosErrorMessage(err, 'Unable to update password.'),
      }
    }
  } else {
    try {
      const { firstName, lastName } = splitFullName(userRow.fullName)
      const existingList = await workos.userManagement.listUsers({ email: userRow.email })
      const found = existingList.data[0]
      let workosId: string
      if (found) {
        const updated = await workos.userManagement.updateUser({
          userId: found.id,
          firstName,
          lastName,
          password: params.newPassword,
          emailVerified: true,
        })
        workosId = updated.id
      } else {
        const created = await workos.userManagement.createUser({
          email: userRow.email,
          password: params.newPassword,
          firstName,
          lastName,
          emailVerified: true,
        })
        workosId = created.id
      }
      await db
        .update(users)
        .set({ workosId, updatedAt: new Date() })
        .where(eq(users.id, userRow.id))
    } catch (err) {
      return {
        ok: false,
        status: 400,
        error: extractWorkosErrorMessage(err, 'Unable to set password.'),
      }
    }
  }

  await recordAuditLog({
    actorId: params.userId,
    actorRole: params.actorRole,
    action: 'identity.password_changed',
    entitySchema: 'identity',
    entityTable: 'users',
    entityId: params.userId,
  })

  return { ok: true }
}

export async function uploadUserAvatarFile(user: SessionUser, file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_AVATAR_BYTES) {
    return { ok: false as const, error: 'Avatar must be between 1 byte and 5 MB' }
  }

  const ext = extForMime(file.type, file.name)
  const assetId = crypto.randomUUID()
  const objectKey = `avatars/${user.id}/${assetId}.${ext}`

  const [pending] = await db
    .insert(profileMedia)
    .values({
      userId: user.id,
      objectKey,
      mimeType: file.type,
      fileSizeBytes: bytes.byteLength,
      status: 'pending',
    })
    .returning()

  await uploadObject({
    bucket: env.s3ProfileBucket,
    key: objectKey,
    body: bytes,
    contentType: file.type,
    cacheControl: PRIVATE_AVATAR_CACHE_CONTROL,
  })

  const previousAvatarId = user.avatarMediaAssetId
  await db.transaction(async (tx) => {
    await tx
      .update(profileMedia)
      .set({ status: 'ready' })
      .where(eq(profileMedia.id, pending.id))
    await tx
      .update(users)
      .set({ avatarMediaAssetId: pending.id, updatedAt: new Date() })
      .where(eq(users.id, user.id))
  })

  if (previousAvatarId) {
    const [oldAsset] = await db
      .select()
      .from(profileMedia)
      .where(eq(profileMedia.id, previousAvatarId))
      .limit(1)
    if (oldAsset) {
      await db.delete(profileMedia).where(eq(profileMedia.id, oldAsset.id))
      await deleteObject(env.s3ProfileBucket, oldAsset.objectKey).catch(() => {})
    }
  }

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: 'user.avatar_updated',
    entitySchema: 'identity',
    entityTable: 'users',
    entityId: user.id,
  })

  const avatarUrl = await getSignedProfileObjectUrl(objectKey)
  return { ok: true as const, avatarMediaAssetId: pending.id, avatarUrl }
}

export async function removeUserAvatar(user: SessionUser): Promise<void> {
  if (!user.avatarMediaAssetId) return

  const [asset] = await db
    .select()
    .from(profileMedia)
    .where(eq(profileMedia.id, user.avatarMediaAssetId))
    .limit(1)

  await db
    .update(users)
    .set({ avatarMediaAssetId: null, updatedAt: new Date() })
    .where(eq(users.id, user.id))

  if (asset) {
    await db.delete(profileMedia).where(eq(profileMedia.id, asset.id))
    await deleteObject(env.s3ProfileBucket, asset.objectKey).catch(() => {})
  }

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: 'user.avatar_removed',
    entitySchema: 'identity',
    entityTable: 'users',
    entityId: user.id,
  })
}
