import fs from 'node:fs/promises'
import mysql from 'mysql2/promise'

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

const required = ['MYSQL_HOST', 'MYSQL_USER', 'MYSQL_DATABASE']
const missing = required.filter((name) => !process.env[name])
if (missing.length) {
  console.error(`Missing MySQL environment variables: ${missing.join(', ')}`)
  process.exit(1)
}

const connection = await mysql.createConnection({
  host: process.env.MYSQL_HOST,
  port: process.env.MYSQL_PORT ? Number(process.env.MYSQL_PORT) : 3306,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  multipleStatements: true,
  allowPublicKeyRetrieval: ['localhost', '127.0.0.1', '::1'].includes(process.env.MYSQL_HOST),
})

try {
  const migration = await fs.readFile(new URL('../db/migrations/001-commerce.sql', import.meta.url), 'utf8')
  await connection.query(migration)
  console.log('Commerce MySQL migration applied.')
} finally {
  await connection.end()
}
