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
    const options: postgres.Options<Record<string, never>> & { max_pipeline: number } = {
      // Supabase's transaction pooler does not support prepared statements.
      prepare: false,
      // One query per connection at a time. The driver otherwise pipelines parallel
      // queries down one connection, and Supabase's pooler can stall on them until
      // the statement timeout, which left admin pages spinning. (A real driver option
      // that its type definitions leave out.)
      max_pipeline: 1,
      max: 5,
      // Opening a connection to the pooler takes about a second (TLS to Singapore),
      // so keep idle ones for a while instead of reconnecting after every pause.
      idle_timeout: 300,
      connect_timeout: 10,
      ssl: isLocal ? false : 'require',
    }
    globalForDb.commerceDb = postgres(url, options)
  }
  return globalForDb.commerceDb
}
