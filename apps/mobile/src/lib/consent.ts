/** Must match CONSENT_VERSION on the website (src/lib/consent.ts). */
export const CONSENT_VERSION = '2026-12-30';
export const CONSENT_REQUIRED = 'Please tick the box to agree before continuing.';

/** Saved on the account at sign-up, and after a sign-in when the policies have changed. */
export const consentMetadata = () => ({ consent_version: CONSENT_VERSION, consent_at: new Date().toISOString() });
