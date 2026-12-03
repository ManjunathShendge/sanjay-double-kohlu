'use client'
import { createBrowserClient } from '@supabase/ssr'
import { getAuthConfig } from './config'
export function getBrowserAuth() {
  const config = getAuthConfig()
  if (!config.ready) throw new Error(config.reason)
  return createBrowserClient(config.url, config.key)
}
