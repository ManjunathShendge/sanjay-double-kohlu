/**
 * The address a rate limit counts by. An IPv6 user (most Indian mobile networks) can pick
 * any address in their /64 block, so the block counts as one visitor. IPv4 stays as is.
 */
export function rateLimitAddress(ip: string): string {
  const address = ip.trim().replace(/^\[|\]$/g, '').split('%')[0].toLowerCase()
  if (!address.includes(':')) return address
  const mapped = address.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/)
  if (mapped) return mapped[1]
  const [head, tail] = address.split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const groups = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right]
  return `${groups.slice(0, 4).map((group) => (Number.parseInt(group, 16) || 0).toString(16)).join(':')}::/64`
}
