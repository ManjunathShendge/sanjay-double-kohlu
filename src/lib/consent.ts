/**
 * Consent to the Terms and Privacy Policy, asked on every form that collects personal
 * data (India's DPDP Act). The version is stored with each order, message and account,
 * so we can show what someone agreed to. Change it when those policies change in a way
 * people must agree to again; signed-in customers are then asked once more.
 */
export const CONSENT_VERSION = '2026-12-30'

export const CONSENT_REQUIRED = 'Please tick the box to agree before continuing.'

/** A ticked box, from a form post ("on"), JSON (true) or a query string ("true"). */
export function hasConsent(value: unknown): boolean {
  return value === true || value === 'on' || value === 'true'
}
