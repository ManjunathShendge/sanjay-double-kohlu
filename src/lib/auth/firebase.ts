'use client'

// Firebase is only the Google sign-in window. The Google ID token it returns is handed
// to Supabase, which keeps the customer's session and account. Firebase web config is
// public by design; it identifies the project and grants nothing on its own.

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

export function hasFirebaseConfig() {
  return Boolean(config.apiKey && config.authDomain && config.projectId && config.appId)
}

export type GooglePopupResult =
  | { ok: true; idToken: string; accessToken?: string }
  | { ok: false; reason: 'closed' | 'blocked' | 'failed' }

/** Opens Google's account chooser and returns its tokens. Loads Firebase only on click. */
export async function signInWithGooglePopup(): Promise<GooglePopupResult> {
  const [{ getApp, getApps, initializeApp }, auth] = await Promise.all([import('firebase/app'), import('firebase/auth')])
  const app = getApps().length ? getApp() : initializeApp(config)
  const firebaseAuth = auth.getAuth(app)
  const provider = new auth.GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  try {
    const result = await auth.signInWithPopup(firebaseAuth, provider)
    const credential = auth.GoogleAuthProvider.credentialFromResult(result)
    // Supabase holds the session from here, so the Firebase session is not kept.
    await auth.signOut(firebaseAuth).catch(() => {})
    if (!credential?.idToken) return { ok: false, reason: 'failed' }
    return { ok: true, idToken: credential.idToken, accessToken: credential.accessToken }
  } catch (error) {
    const code = (error as { code?: string })?.code ?? ''
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return { ok: false, reason: 'closed' }
    if (code === 'auth/popup-blocked') return { ok: false, reason: 'blocked' }
    return { ok: false, reason: 'failed' }
  }
}
