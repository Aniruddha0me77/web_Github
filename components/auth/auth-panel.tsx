'use client'

import { signInWithPopup } from 'firebase/auth'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { signInWithGoogle, signUpWithGoogle } from '@/app/actions/auth'
import { firebaseAuth, googleProvider } from '@/lib/firebase-client'

type Mode = 'signin' | 'signup'
type Pending = { idToken: string; mode: Mode }

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  )
}

function friendlyError(error: unknown): string {
  const code = (error as { code?: string } | null)?.code
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return 'Sign-in was closed. Try again.'
    case 'auth/unauthorized-domain':
      return 'This web address is not allowed in Firebase yet. Add it under Authentication → Settings → Authorized domains.'
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Google sign-in is not turned on in your Firebase project.'
    case 'auth/network-request-failed':
      return 'Network problem. Check your internet connection and try again.'
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google window. Allow pop-ups for this site and try again.'
    case 'auth/operation-not-supported-in-this-environment':
      return 'This browser cannot open the Google window. Open this site in Chrome, Safari or Firefox and try again.'
    case 'auth/web-storage-unsupported':
      return 'Your browser blocks site storage. Turn off private mode or allow site data for this site, then try again.'
    case 'auth/missing-initial-state':
      return 'The Google sign-in expired. Try again.'
    default:
      if (error instanceof Error && /NEXT_PUBLIC_FIREBASE/.test(error.message)) {
        return 'Firebase settings are missing. Add the NEXT_PUBLIC_FIREBASE_* values.'
      }
      if (error instanceof Error && /missing initial state/i.test(error.message)) {
        return 'The Google sign-in expired. Try again.'
      }
      return 'Could not sign in with Google. Try again.'
  }
}

export function AuthPanel() {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('signin')
  const [pending, setPending] = useState<Pending | null>(null)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [flowing, setFlowing] = useState(false)
  const flowTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (flowTimer.current) clearTimeout(flowTimer.current)
    }
  }, [])

  const enterDrive = () => {
    router.replace('/drive')
    router.refresh()
  }

  const afterGoogle = async (idToken: string, forMode: Mode) => {
    if (forMode === 'signup') {
      setPending({ idToken, mode: 'signup' })
      return
    }
    const result = await signInWithGoogle(idToken)
    if (result.ok) {
      enterDrive()
      return
    }
    if (result.needsPassword) {
      setPending({ idToken, mode: 'signin' })
      return
    }
    setError(result.error)
  }

  const startGoogle = async (forMode: Mode) => {
    setError(null)
    setBusy(true)
    try {
      const auth = firebaseAuth()
      const result = await signInWithPopup(auth, googleProvider())
      await afterGoogle(await result.user.getIdToken(), forMode)
    } catch (err) {
      console.error('[auth]', err)
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!pending) return
    setError(null)
    setBusy(true)
    try {
      const result =
        pending.mode === 'signup'
          ? await signUpWithGoogle(pending.idToken, password)
          : await signInWithGoogle(pending.idToken, password)
      if (result.ok) {
        enterDrive()
        return
      }
      if (result.error) setError(result.error)
    } catch (err) {
      console.error('[auth] password', err)
      setError('Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const switchMode = (next: Mode) => {
    if (next === mode) return
    setMode(next)
    setPending(null)
    setPassword('')
    setError(null)
    setFlowing(false)
    if (flowTimer.current) clearTimeout(flowTimer.current)
    // Restart the wobble on the next frame so a quick double switch still plays it.
    requestAnimationFrame(() => {
      setFlowing(true)
      flowTimer.current = setTimeout(() => setFlowing(false), 640)
    })
  }

  const isSignup = mode === 'signup'

  return (
    <div className="glass rounded-3xl p-6 md:p-8">
      <div className="flex flex-col gap-2">
        <div key={mode} className="liquid-swap flex flex-col gap-2">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            {isSignup ? 'Create your account' : 'Welcome back'}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {isSignup
              ? 'Sign up with Google, then enter the Private-Cloud sign-up password.'
              : 'Continue with Google and enter your Private-Cloud password.'}
          </p>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Sign in or sign up"
        className="liquid-toggle mt-5 grid grid-cols-2 gap-1 rounded-xl p-1 text-sm"
      >
        <span
          aria-hidden="true"
          data-pos={mode}
          className={`liquid-blob ${flowing ? 'is-moving' : ''}`}
        />
        <button
          type="button"
          role="tab"
          aria-selected={!isSignup}
          onClick={() => switchMode('signin')}
          disabled={busy}
          className={`liquid-tab relative z-10 h-9 rounded-lg font-medium ${!isSignup ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          Sign in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isSignup}
          onClick={() => switchMode('signup')}
          disabled={busy}
          className={`liquid-tab relative z-10 h-9 rounded-lg font-medium ${isSignup ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          Sign up
        </button>
      </div>

      <div key={pending ? `${mode}-password` : `${mode}-start`} className="liquid-swap">
        {!pending ? (
        <button
          type="button"
          onClick={() => startGoogle(mode)}
          disabled={busy}
          className="mt-5 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-white px-4 text-sm font-semibold text-[#1f1f1f] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <GoogleIcon />
          <span>
            {busy ? 'Opening Google…' : isSignup ? 'Sign up with Google' : 'Continue with Google'}
          </span>
        </button>
      ) : (
        <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Google account verified.{' '}
            {pending.mode === 'signup'
              ? 'Enter the Private-Cloud sign-up password to finish.'
              : 'Enter your Private-Cloud password.'}
          </p>
          <label className="flex flex-col gap-1 text-sm">
            <span>{pending.mode === 'signup' ? 'Sign-up password' : 'Password'}</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={pending.mode === 'signup' ? 'off' : 'current-password'}
              required
              autoFocus
              className="h-11 rounded-xl border border-white/15 bg-white/5 px-3 text-foreground outline-none focus:border-white/40"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-white px-4 text-sm font-semibold text-[#1f1f1f] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? 'Please wait…' : pending.mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPending(null)
              setPassword('')
              setError(null)
            }}
            disabled={busy}
            className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Use a different Google account
          </button>
        </form>
      )}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-destructive/15 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
        Google checks your account. Your name and Gmail address are saved to this drive only. Sign up needs the
        Private-Cloud sign-up password. Your password is stored as a secret hash, never as plain text.
      </p>
    </div>
  )
}
