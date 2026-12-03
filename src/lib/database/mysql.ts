import 'server-only'

import mysql, { type Pool } from 'mysql2/promise'

let pool: Pool | null = null

export function hasMySqlConfig() {
  return Boolean(
    process.env.MYSQL_HOST
    && process.env.MYSQL_DATABASE
    && process.env.MYSQL_USER
  )
}

export function getMySqlPool() {
  if (!hasMySqlConfig()) {
    throw new Error('MySQL is not configured. Set MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, and MYSQL_DATABASE.')
  }
  if (!pool) {
    const host = process.env.MYSQL_HOST ?? ''
    const isLoopback = host === 'localhost' || host === '127.0.0.1' || host === '::1'
    pool = mysql.createPool({
      host,
      port: process.env.MYSQL_PORT ? Number(process.env.MYSQL_PORT) : 3306,
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE,
      timezone: 'Z',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      allowPublicKeyRetrieval: isLoopback,
    })
  }
  return pool
}
