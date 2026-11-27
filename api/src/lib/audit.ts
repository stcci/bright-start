import { sql } from 'drizzle-orm'
import { auditLogs, dailyLoginStats, loginEvents } from '@brightstart/db'
import { db } from './db.ts'
import type { UserRole } from './session.ts'

export async function recordAuditLog(params: {
  actorId: string | null
  actorRole: UserRole | null
  action: string
  entitySchema: 'identity' | 'directory' | 'gallery' | 'lms'
  entityTable: string
  entityId?: string | null
  metadata?: Record<string, unknown> | null
}): Promise<void> {
  let metadata = params.metadata ?? null
  if (metadata && Buffer.byteLength(JSON.stringify(metadata), 'utf8') > 1000) {
    metadata = { truncated: true }
  }

  await db.insert(auditLogs).values({
    actorId: params.actorId,
    actorRole: params.actorRole,
    action: params.action,
    entitySchema: params.entitySchema,
    entityTable: params.entityTable,
    entityId: params.entityId ?? null,
    metadata,
  })
}

export async function recordLoginEvent(params: {
  userId: string
  districtId: string | null
  role: UserRole
  ipAddress?: string | null
}): Promise<void> {
  const today = new Date().toISOString().slice(0, 10)

  await db.transaction(async (tx) => {
    await tx.insert(loginEvents).values({
      userId: params.userId,
      districtId: params.districtId,
      role: params.role,
      ipAddress: params.ipAddress ?? null,
    })

    await tx
      .insert(dailyLoginStats)
      .values({
        day: today,
        districtId: params.districtId,
        role: params.role,
        loginCount: 1,
      })
      .onConflictDoUpdate({
        target: [dailyLoginStats.day, dailyLoginStats.districtId, dailyLoginStats.role],
        set: {
          loginCount: sql`${dailyLoginStats.loginCount} + 1`,
        },
      })
  })
}
