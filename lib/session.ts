import 'server-only'
import { cookies } from 'next/headers'
import { db } from './db'
import { newSessionToken, sha256 } from './security'

const COOKIE_NAME = 'tidepool_session'
const SESSION_DAYS = 30

export type SessionUser = { id: string; name: string; email: string }

function cookieOptions(expires: Date) {
  return {
    httpOnly: true,
    secure: true,
    sameSite: 'none' as const,
    path: '/',
    expires,
  }
}

export async function createSession(userId: string) {
  const sql = await db()
  const token = newSessionToken()
  const now = Date.now()
  const expires = new Date(now + SESSION_DAYS * 24 * 60 * 60 * 1000)
  await sql`INSERT INTO sessions (id, token_hash, user_id, expires_at, last_seen, created_at)
    VALUES (${crypto.randomUUID()}, ${sha256(token)}, ${userId}, ${expires.getTime()}, ${now}, ${now})`
  const store = await cookies()
  store.set(COOKIE_NAME, token, cookieOptions(expires))
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies()
  const token = store.get(COOKIE_NAME)?.value
  if (!token) return null
  const sql = await db()
  const rows = await sql<SessionUser>`SELECT u.id, u.name, u.email FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${sha256(token)} AND s.expires_at > ${Date.now()}
    LIMIT 1`
  return rows[0] ?? null
}

export async function touchSession() {
  const store = await cookies()
  const token = store.get(COOKIE_NAME)?.value
  if (!token) return null
  const sql = await db()
  const rows = await sql<{ user_id: string }>`UPDATE sessions SET last_seen = ${Date.now()}
    WHERE token_hash = ${sha256(token)} AND expires_at > ${Date.now()}
    RETURNING user_id`
  return rows[0]?.user_id ?? null
}

export async function destroySession() {
  const store = await cookies()
  const token = store.get(COOKIE_NAME)?.value
  if (token) {
    const sql = await db()
    await sql`DELETE FROM sessions WHERE token_hash = ${sha256(token)}`
  }
  store.delete(COOKIE_NAME)
}
