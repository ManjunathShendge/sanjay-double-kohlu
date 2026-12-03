import 'server-only'

import postgres from 'postgres'

export type Transaction = postgres.TransactionSql

const globalForDb = globalThis as typeof globalThis & { commerceDb?: postgres.Sql }

export function hasDatabaseConfig() {
  return Boolean(process.env.DATABASE_URL)
}

/** Server-only Postgres connection (Supabase). Never expose this to the browser. */
export function getDatabase() {
  if (!hasDatabaseConfig()) {
    throw new Error('The database is not configured. Set DATABASE_URL.')
  }
  // Reuse one pool across hot reloads in development.
  if (!globalForDb.commerceDb) {
    const url = process.env.DATABASE_URL ?? ''
    const host = new URL(url).hostname
    const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1'
    globalForDb.commerceDb = postgres(url, {
      // Supabase's transaction pooler does not support prepared statements.
      prepare: false,
      max: 5,
      idle_timeout: 20,
      connect_timeout: 10,
      ssl: isLocal ? false : 'require',
    })
  }
  return globalForDb.commerceDb
}
