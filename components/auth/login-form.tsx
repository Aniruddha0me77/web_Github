'use client'

import { useActionState, useState } from 'react'
import { requestLoginCode, verifyLoginCode } from '@/app/actions/auth'
import { Field, FormMessage, SubmitButton } from './field'

type Defaults = { name: string; email: string; notice?: string }

export function LoginForm({ defaults }: { defaults: Defaults }) {
  const [requestState, requestAction, requesting] = useActionState(requestLoginCode, null)
  const [verifyState, verifyAction, verifying] = useActionState(verifyLoginCode, null)
  const [editing, setEditing] = useState(false)

  const codeSent = requestState?.ok && requestState.email && !editing

  if (codeSent) {
    return (
      <div className="flex flex-col gap-4">
        <form action={verifyAction} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-2xl font-semibold">Check your Gmail</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {requestState.message ?? 'Enter the 6-digit code we sent you.'}
            </p>
          </div>
          <input type="hidden" name="email" value={requestState.email} />
          <Field
            label="Verification code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            placeholder="••••••"
            className="text-center font-mono text-2xl tracking-[0.5em]"
            autoFocus
            required
          />
          {verifyState && !verifyState.ok && (
            <FormMessage tone="error">{verifyState.error}</FormMessage>
          )}
          <SubmitButton pending={verifying}>Verify and open drive</SubmitButton>
        </form>
        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Use a different account
          </button>
          <form action={requestAction}>
            <input type="hidden" name="name" value={requestState.name} />
            <input type="hidden" name="email" value={requestState.email} />
            <button
              type="submit"
              disabled={requesting}
              className="font-semibold text-primary underline-offset-4 hover:underline disabled:opacity-60"
            >
              Resend code
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <form action={(data) => { setEditing(false); requestAction(data) }} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-2xl font-semibold">Welcome back</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          No password — we&apos;ll email a one-time code to your Gmail.
        </p>
      </div>
      {defaults.notice && <FormMessage tone="info">{defaults.notice}</FormMessage>}
      <Field
        label="Name"
        name="name"
        autoComplete="name"
        defaultValue={defaults.name}
        required
        minLength={2}
        maxLength={60}
      />
      <Field
        label="Gmail address"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@gmail.com"
        defaultValue={defaults.email}
        pattern="[^@\s]+@(gmail|googlemail)\.com"
        title="Use a Gmail address"
        required
      />
      {requestState && !requestState.ok && (
        <FormMessage tone="error">{requestState.error}</FormMessage>
      )}
      <SubmitButton pending={requesting}>Send verification code</SubmitButton>
    </form>
  )
}
