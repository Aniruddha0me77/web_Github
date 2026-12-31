'use server'

import { redirect } from 'next/navigation'
import { ConfigError, db } from '@/lib/db'
import { sendLoginCode } from '@/lib/email'
import {
  newLoginCode,
  normalizeGmail,
  normalizeName,
  safeEqual,
  sha256,
} from '@/lib/security'
import { createSession, destroySession } from '@/lib/session'

export type ActionResult =
  | { ok: true; message?: string; email?: string; name?: string }
  | { ok: false; error: string }

const CODE_TTL_MINUTES = 10
const RESEND_COOLDOWN_SECONDS = 60
const MAX_ATTEMPTS = 5

function failure(error: unknown, fallback: string): ActionResult {
  if (error instanceof ConfigError) return { ok: false, error: error.message }
  console.error('[auth]', error)
  return { ok: false, error: fallback }
}

export async function signUp(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const name = normalizeName(formData.get('name'))
  const email = normalizeGmail(formData.get('email'))
  const password = formData.get('password')

  if (!name) return { ok: false, error: 'Enter a name between 2 and 60 characters.' }
  if (!email) return { ok: false, error: 'Use a valid Gmail address (ending in @gmail.com).' }
  if (typeof password !== 'string' || password.length === 0 || password.length > 200) {
    return { ok: false, error: 'Enter the access password.' }
  }

  const accessPassword = process.env.SIGNUP_PASSWORD
  if (!accessPassword) {
    return { ok: false, error: 'SIGNUP_PASSWORD is not set. Add it in Vars to allow sign ups.' }
  }
  if (!safeEqual(password, accessPassword)) {
    return { ok: false, error: 'That access password is incorrect.' }
  }

  try {
    const sql = await db()
    const rows = await sql`INSERT INTO users (name, email) VALUES (${name}, ${email})
      ON CONFLICT (email) DO NOTHING RETURNING id`
    if (rows.length === 0) {
      return { ok: false, error: 'An account with this Gmail already exists. Log in instead.' }
    }
    return { ok: true, message: 'Account created. Log in with your name and Gmail.', email, name }
  } catch (error) {
    return failure(error, 'Could not create your account. Try again.')
  }
}

export async function requestLoginCode(
  _: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const name = normalizeName(formData.get('name'))
  const email = normalizeGmail(formData.get('email'))
  if (!name) return { ok: false, error: 'Enter the name you signed up with.' }
  if (!email) return { ok: false, error: 'Use the Gmail address you signed up with.' }

  try {
    const sql = await db()
    const users = await sql`SELECT id, name FROM users
      WHERE email = ${email} AND lower(name) = lower(${name}) LIMIT 1`
    const user = users[0] as { id: string; name: string } | undefined
    if (!user) {
      return { ok: false, error: 'No account matches that name and Gmail.' }
    }

    const recent = await sql`SELECT 1 FROM login_codes WHERE email = ${email}
      AND sent_at > now() - make_interval(secs => ${RESEND_COOLDOWN_SECONDS})`
    if (recent.length > 0) {
      return { ok: true, email, name, message: 'A code was just sent. Check your inbox.' }
    }

    const code = newLoginCode()
    await sql`INSERT INTO login_codes (email, code_hash, expires_at, attempts, sent_at)
      VALUES (${email}, ${sha256(`${email}:${code}`)},
        now() + make_interval(mins => ${CODE_TTL_MINUTES}), 0, now())
      ON CONFLICT (email) DO UPDATE SET code_hash = EXCLUDED.code_hash,
        expires_at = EXCLUDED.expires_at, attempts = 0, sent_at = now()`

    try {
      await sendLoginCode(email, user.name, code)
    } catch (error) {
      await sql`DELETE FROM login_codes WHERE email = ${email}`
      throw error
    }
    return { ok: true, email, name, message: `We sent a 6-digit code to ${email}.` }
  } catch (error) {
    return failure(error, 'Could not send the verification code. Try again.')
  }
}

export async function verifyLoginCode(
  _: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const email = normalizeGmail(formData.get('email'))
  const code = String(formData.get('code') ?? '').replace(/\D/g, '')
  if (!email) return { ok: false, error: 'Session expired. Start again.' }
  if (code.length !== 6) return { ok: false, error: 'Enter the 6-digit code.' }

  let userId: string
  try {
    const sql = await db()
    const rows = await sql`UPDATE login_codes SET attempts = attempts + 1
      WHERE email = ${email} AND expires_at > now() AND attempts < ${MAX_ATTEMPTS}
      RETURNING code_hash`
    const stored = rows[0]?.code_hash as string | undefined
    if (!stored) {
      return { ok: false, error: 'This code expired or had too many attempts. Request a new one.' }
    }
    if (!safeEqual(stored, sha256(`${email}:${code}`))) {
      return { ok: false, error: 'That code is not correct.' }
    }
    await sql`DELETE FROM login_codes WHERE email = ${email}`
    const users = await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`
    if (!users[0]) return { ok: false, error: 'Account not found.' }
    userId = users[0].id as string
    await createSession(userId)
  } catch (error) {
    return failure(error, 'Could not verify the code. Try again.')
  }
  redirect('/drive')
}

export async function signOut() {
  try {
    await destroySession()
  } catch (error) {
    console.error('[auth] sign out', error)
  }
  redirect('/')
}
