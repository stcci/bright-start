import { Hono } from 'hono'
import { ListBucketsCommand } from '@aws-sdk/client-s3'
import { sql } from 'drizzle-orm'
import { db } from '../lib/db.ts'
import { s3 } from '../lib/s3.ts'

export const healthRoutes = new Hono()

healthRoutes.get('/health', async (c) => {
  try {
    await db.execute(sql`SELECT 1`)
    await s3.send(new ListBucketsCommand({}))
    return c.json({ ok: true, db: 'up', s3: 'up' })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Health check failed'
    return c.json({ ok: false, error: message }, 503)
  }
})
