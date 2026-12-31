import 'server-only'
import { NextResponse } from 'next/server'
import { ConfigError } from './db'
import { getSessionUser, type SessionUser } from './session'

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    return new URL(origin).host === request.headers.get('host')
  } catch {
    return false
  }
}

export async function withUser(
  handler: (user: SessionUser) => Promise<Response>,
): Promise<Response> {
  try {
    const user = await getSessionUser()
    if (!user) return jsonError('Not signed in.', 401)
    return await handler(user)
  } catch (error) {
    if (error instanceof ConfigError) return jsonError(error.message, 503)
    console.error('[api]', error)
    return jsonError('Something went wrong.', 500)
  }
}

export function cleanName(input: unknown, max = 120) {
  if (typeof input !== 'string') return null
  const name = input.replace(/[\u0000-\u001f/\\]/g, '').trim()
  return name.length > 0 && name.length <= max ? name : null
}
