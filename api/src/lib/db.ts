import { createDb } from '@brightstart/db'
import { env } from '../env.ts'

const { pool, db } = createDb(env.databaseUrl)

export { pool, db }
