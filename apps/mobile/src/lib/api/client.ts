import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { env } from '@/config/env';
import { getSupabaseClient } from '@/lib/supabase/client';

export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }
let sessionPromise: Promise<string> | undefined;
export function apiOrigin() {
  if (!env.apiUrl) throw new Error('The store connection is unavailable. Please try again later.');
  return env.apiUrl;
}
/** Opens a page of the website in the in-app browser, for content designed only for the web. */
export const openWebPage = (path: string) => WebBrowser.openBrowserAsync(`${apiOrigin()}${path}`);
export async function shoppingKey(): Promise<string> {
  sessionPromise ??= (async () => {
    const stored = await SecureStore.getItemAsync('shopping-key');
    if (stored) return stored;
    const response = await fetch(`${apiOrigin()}/api/mobile/session`);
    const key = response.headers.get('x-cart-key');
    if (!response.ok || !key) throw new Error('Could not start a shopping session.');
    await SecureStore.setItemAsync('shopping-key', key);
    return key;
  })().catch(error => { sessionPromise = undefined; throw error; });
  return sessionPromise;
}
export async function resetShoppingSession() {
  await SecureStore.deleteItemAsync('shopping-key');
  sessionPromise = undefined;
}
export async function api<T>(path: string, body?: unknown, options: { signal?: AbortSignal; orderKey?: string } = {}): Promise<T> {
  const key = await shoppingKey();
  const session = env.supabase ? (await getSupabaseClient().auth.getSession()).data.session : null;
  const response = await fetch(`${apiOrigin()}/api/mobile/${path}`, {
    method: body === undefined ? 'GET' : 'POST', signal: options.signal,
    headers: { 'Content-Type': 'application/json', 'X-Cart-Key': key,
      ...(options.orderKey ? { 'X-Order-Key': options.orderKey } : {}),
      ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json();
  if (!response.ok) throw new ApiError(data.message || 'Please try again.', response.status);
  const next = response.headers.get('x-cart-key');
  if (next && next !== key) { await SecureStore.setItemAsync('shopping-key', next); sessionPromise = Promise.resolve(next); }
  return data as T;
}
