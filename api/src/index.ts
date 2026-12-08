import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { env } from './env.ts'
import { adminAuditRoutes } from './routes/adminAudit.ts'
import { adminDirectoryRoutes } from './routes/adminDirectory.ts'
import { adminProfileRoutes } from './routes/adminProfile.ts'
import { authRoutes } from './routes/auth.ts'
import { directoryRoutes } from './routes/directory.ts'
import { galleryRoutes } from './routes/gallery.ts'
import { healthRoutes } from './routes/health.ts'
import { invitationRoutes } from './routes/invitations.ts'
import { portalRoutes } from './routes/portal.ts'
import { uploadRoutes } from './routes/uploads.ts'

const app = new Hono()

app.use(
  '/api/*',
  cors({
    origin: env.corsOrigins,
    credentials: true,
  }),
)

app.use('/api/admin/*', async (c, next) => {
  await next()
  c.header('Cache-Control', 'no-store')
})

app.route('/api', healthRoutes)
app.route('/api', directoryRoutes)
app.route('/api', adminDirectoryRoutes)
app.route('/api', adminAuditRoutes)
app.route('/api', adminProfileRoutes)
app.route('/api', authRoutes)
app.route('/api', invitationRoutes)
app.route('/api', uploadRoutes)
app.route('/api', galleryRoutes)
app.route('/api', portalRoutes)

app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'Internal server error' }, 500)
})

serve(
  {
    fetch: app.fetch,
    port: env.port,
  },
  (info) => {
    console.log(`BrightStart API listening on http://localhost:${info.port}`)
  },
)
