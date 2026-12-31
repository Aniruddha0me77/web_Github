import 'server-only'
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'

export function sha256(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

export function safeEqual(a: string, b: string) {
  const left = createHash('sha256').update(a).digest()
  const right = createHash('sha256').update(b).digest()
  return timingSafeEqual(left, right)
}

export function newSessionToken() {
  return randomBytes(32).toString('base64url')
}

export function newLoginCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, '0')
}

const GMAIL_PATTERN = /^[a-z0-9](?:[a-z0-9.+_-]{0,62})@(gmail\.com|googlemail\.com)$/

export function normalizeGmail(input: unknown) {
  if (typeof input !== 'string') return null
  const email = input.trim().toLowerCase()
  return GMAIL_PATTERN.test(email) ? email : null
}

export function normalizeName(input: unknown) {
  if (typeof input !== 'string') return null
  const name = input.trim().replace(/\s+/g, ' ')
  return name.length >= 2 && name.length <= 60 ? name : null
}

export function isUuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  )
}
