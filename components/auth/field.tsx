import { useId, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }

export function Field({ label, hint, id, className, ...props }: FieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={inputId}
        className={cn(
          'glass-input h-11 rounded-xl px-3.5 text-base text-foreground placeholder:text-muted-foreground/80',
          className,
        )}
        {...props}
      />
      {hint && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  )
}

export function FormMessage({ tone, children }: { tone: 'error' | 'info'; children: string }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-xl px-3.5 py-2.5 text-sm leading-relaxed',
        tone === 'error' ? 'bg-destructive/15 text-destructive' : 'bg-accent text-foreground',
      )}
    >
      {children}
    </p>
  )
}

export function SubmitButton({ pending, children }: { pending: boolean; children: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-11 rounded-xl bg-primary px-4 font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-60"
    >
      {pending ? 'Please wait…' : children}
    </button>
  )
}
