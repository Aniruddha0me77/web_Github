import 'server-only'
import { createRemoteJWKSet, jwtVerify } from 'jose'

// Google's public keys that sign Firebase ID tokens. No service account key is needed.
const GOOGLE_KEYS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
)

export type GoogleIdentity = { uid: string; email: string; name: string }

export async function verifyFirebaseToken(idToken: string): Promise<GoogleIdentity> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  if (!projectId) throw new Error('NEXT_PUBLIC_FIREBASE_PROJECT_ID is not set.')

  const { payload } = await jwtVerify(idToken, GOOGLE_KEYS, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
    algorithms: ['RS256'],
  })

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : ''
  if (!payload.sub || !email || payload.email_verified !== true) {
    throw new Error('The Google account has no verified email.')
  }

  const rawName = typeof payload.name === 'string' ? payload.name.trim().replace(/\s+/g, ' ') : ''
  const name = (rawName || email.split('@')[0]).slice(0, 60)

  return { uid: payload.sub, email, name }
}
