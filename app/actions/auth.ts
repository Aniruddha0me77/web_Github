'use server'

import { redirect } from 'next/navigation'
import { ConfigError, db } from '@/lib/db'
import { verifyFirebaseToken } from '@/lib/firebase-admin'
import { hashPassword, sameSecret, verifyPassword } from '@/lib/password'
import { createSession, destroySession } from '@/lib/session'

export type AuthResult = { ok: true } | { ok: false; error: string; needsPassword?: boolean }

async function verifiedIdentity(idToken: string) {
  if (typeof idToken !== 'string' || idToken.length === 0 || idToken.length > 4096) return null
  try {
    return await verifyFirebaseToken(idToken)
  } catch (error) {
    console.error('[auth] token', error)
    return null
  }
}

export async function signUpWithGoogle(idToken: string, password: string): Promise<AuthResult> {
  // Sign up is closed unless the person types the one preset password.
  const preset = process.env.SIGNUP_PASSWORD
  if (!preset) {
    return { ok: false, error: 'Sign up is closed right now. Ask the owner for the sign-up password.' }
  }
  if (typeof password !== 'string' || password.length === 0 || password.length > 200) {
    return { ok: false, error: 'Enter the Private-Cloud sign-up password.' }
  }
  if (!(await sameSecret(password, preset))) {
    return { ok: false, error: 'Wrong sign-up password. Ask the owner for the correct one.' }
  }

  const identity = await verifiedIdentity(idToken)
  if (!identity) return { ok: false, error: 'Could not verify your Google account. Try again.' }

  try {
    const sql = await db()
    const existing = await sql<{ id: string; password_hash: string | null }>`SELECT id, password_hash FROM users
      WHERE email = ${identity.email} LIMIT 1`
    const hash = await hashPassword(password)
    let userId: string | undefined

    if (existing[0]) {
      if (existing[0].password_hash) {
        return { ok: false, error: 'This Google account already has an account. Sign in instead.' }
      }
      userId = existing[0].id
      await sql`UPDATE users SET name = ${identity.name}, password_hash = ${hash} WHERE id = ${userId}`
    } else {
      const rows = await sql<{ id: string }>`INSERT INTO users (id, name, email, password_hash, created_at)
        VALUES (${crypto.randomUUID()}, ${identity.name}, ${identity.email}, ${hash}, ${Date.now()})
        ON CONFLICT (email) DO UPDATE SET name = excluded.name, password_hash = excluded.password_hash
        RETURNING id`
      userId = rows[0]?.id
    }

    if (!userId) return { ok: false, error: 'Could not create your account. Try again.' }
    await createSession(userId)
  } catch (error) {
    if (error instanceof ConfigError) return { ok: false, error: error.message }
    console.error('[auth] sign up', error)
    return { ok: false, error: 'Could not create your account. Try again.' }
  }

  return { ok: true }
}

export async function signInWithGoogle(idToken: string, password?: string): Promise<AuthResult> {
  const identity = await verifiedIdentity(idToken)
  if (!identity) return { ok: false, error: 'Could not verify your Google account. Try again.' }

  try {
    const sql = await db()
    const rows = await sql<{ id: string; password_hash: string | null }>`SELECT id, password_hash FROM users
      WHERE email = ${identity.email} LIMIT 1`
    const user = rows[0]
    if (!user) {
      return { ok: false, error: 'No account for this Google email yet. Use Sign up first.' }
    }

    if (user.password_hash) {
      if (typeof password !== 'string' || password.length === 0) {
        return { ok: false, needsPassword: true, error: '' }
      }
      if (!(await verifyPassword(password, user.password_hash))) {
        return { ok: false, error: 'Wrong password. Try again.' }
      }
    }

    await sql`UPDATE users SET name = ${identity.name} WHERE id = ${user.id}`
    await createSession(user.id)
  } catch (error) {
    if (error instanceof ConfigError) return { ok: false, error: error.message }
    console.error('[auth] sign in', error)
    return { ok: false, error: 'Could not sign you in. Try again.' }
  }

  return { ok: true }
}

export async function signOut() {
  try {
    await destroySession()
  } catch (error) {
    console.error('[auth] sign out', error)
  }
  redirect('/')
}
