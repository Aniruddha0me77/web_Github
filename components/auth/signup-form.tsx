'use client'

import { useActionState, useEffect } from 'react'
import { signUp } from '@/app/actions/auth'
import { Field, FormMessage, SubmitButton } from './field'

export function SignupForm({
  onCreated,
}: {
  onCreated: (name: string, email: string, notice?: string) => void
}) {
  const [state, action, pending] = useActionState(signUp, null)

  useEffect(() => {
    if (state?.ok && state.email && state.name) onCreated(state.name, state.email, state.message)
  }, [state, onCreated])

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-2xl font-semibold">Create your drive</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Use your Gmail and the access password you were given.
        </p>
      </div>
      <Field label="Name" name="name" autoComplete="name" required minLength={2} maxLength={60} />
      <Field
        label="Gmail address"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@gmail.com"
        pattern="[^@\s]+@(gmail|googlemail)\.com"
        title="Use a Gmail address"
        required
      />
      <Field
        label="Access password"
        name="password"
        type="password"
        autoComplete="off"
        required
        hint="Shared by the drive owner. You won't need it to log in later."
      />
      {state && !state.ok && <FormMessage tone="error">{state.error}</FormMessage>}
      <SubmitButton pending={pending}>Create account</SubmitButton>
    </form>
  )
}
