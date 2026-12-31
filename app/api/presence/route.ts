import { NextResponse } from 'next/server'
import { ConfigError, db } from '@/lib/db'
import { jsonError } from '@/lib/api'
import { touchSession } from '@/lib/session'

export const dynamic = 'force-dynamic'

const ONLINE_WINDOW_SECONDS = 30

export async function POST() {
  try {
    const userId = await touchSession()
    if (!userId) return jsonError('Not signed in.', 401)
    const sql = await db()
    const rows = await sql`SELECT count(DISTINCT user_id)::int AS online FROM sessions
      WHERE expires_at > now() AND last_seen > now() - make_interval(secs => ${ONLINE_WINDOW_SECONDS})`
    return NextResponse.json({ online: rows[0]?.online ?? 1 })
  } catch (error) {
    if (error instanceof ConfigError) return jsonError(error.message, 503)
    console.error('[presence]', error)
    return jsonError('Presence unavailable.', 500)
  }
}
