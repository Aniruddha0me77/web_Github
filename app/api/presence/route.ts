import { NextResponse } from 'next/server'
import { ConfigError, db } from '@/lib/db'
import { isSameOrigin, jsonError } from '@/lib/api'
import { touchSession } from '@/lib/session'

export const dynamic = 'force-dynamic'

const ONLINE_WINDOW_MS = 30_000

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Forbidden.', 403)
  try {
    const userId = await touchSession()
    if (!userId) return jsonError('Not signed in.', 401)
    const now = Date.now()
    const sql = await db()
    const rows = await sql<{ online: number }>`SELECT count(DISTINCT user_id) AS online FROM sessions
      WHERE expires_at > ${now} AND last_seen > ${now - ONLINE_WINDOW_MS}`
    return NextResponse.json({ online: Number(rows[0]?.online ?? 1) })
  } catch (error) {
    if (error instanceof ConfigError) return jsonError(error.message, 503)
    console.error('[presence]', error)
    return jsonError('Presence unavailable.', 500)
  }
}
