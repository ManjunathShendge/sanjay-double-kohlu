import fs from 'node:fs/promises'
import postgres from 'postgres'

try {
  const envFile = await fs.readFile(new URL('../.env.local', import.meta.url), 'utf8')
  for (const line of envFile.split(/\r?\n/)) {
    const match = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/)
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '')
    }
  }
} catch {
  // Environment variables may be supplied by the process instead.
}

if (!process.env.DATABASE_URL) {
  console.error('Missing DATABASE_URL. Copy the Supabase connection string (Connect > Session pooler) into .env.local.')
  process.exit(1)
}

const host = new URL(process.env.DATABASE_URL).hostname
const isLocal = ['localhost', '127.0.0.1', '::1'].includes(host)
const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, ssl: isLocal ? false : 'require', onnotice: () => {} })

try {
  await sql`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`
  await sql`ALTER TABLE schema_migrations ENABLE ROW LEVEL SECURITY`
  const applied = new Set((await sql`SELECT name FROM schema_migrations`).map((row) => row.name))
  const directory = new URL('../db/migrations/', import.meta.url)
  const files = (await fs.readdir(directory)).filter((name) => name.endsWith('.sql')).sort()

  for (const name of files) {
    if (applied.has(name)) continue
    const migration = await fs.readFile(new URL(name, directory), 'utf8')
    await sql.begin(async (tx) => {
      await tx.unsafe(migration)
      await tx`INSERT INTO schema_migrations (name) VALUES (${name})`
    })
    console.log(`Applied ${name}`)
  }
  console.log('Database is up to date.')
} finally {
  await sql.end()
}
