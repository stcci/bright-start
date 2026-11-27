import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/schema/index.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/brightstart',
  },
  schemaFilter: ['directory', 'identity', 'media', 'gallery', 'audit'],
  strict: true,
  verbose: true,
})
