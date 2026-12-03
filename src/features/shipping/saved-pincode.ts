// Remembers the shopper's last checked pincode in this browser, so checkout can prefill it.
const KEY = 'delivery-pincode'

export function readSavedPincode(): string {
  try {
    return (typeof window !== 'undefined' && window.localStorage.getItem(KEY)) || ''
  } catch {
    return ''
  }
}

export function savePincode(pincode: string) {
  try {
    window.localStorage.setItem(KEY, pincode)
  } catch {
    // Storage can be unavailable (private mode, blocked site data); the check still works.
  }
}
