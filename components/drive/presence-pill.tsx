'use client'

import useSWR from 'swr'
import { fetchJson } from './types'

const ping = (url: string) => fetchJson<{ online: number }>(url, { method: 'POST' })

export function PresencePill() {
  const { data, error } = useSWR('/api/presence', ping, {
    refreshInterval: 10_000,
    revalidateOnFocus: true,
  })
  const online = data?.online

  return (
    <div
      className="glass flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm"
      role="status"
      aria-live="polite"
    >
      <span className="relative flex size-2.5" aria-hidden="true">
        {!error && <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70" />}
        <span className={`relative inline-flex size-2.5 rounded-full ${error ? 'bg-muted-foreground' : 'bg-primary'}`} />
      </span>
      <span className="font-semibold tabular-nums">{online ?? '—'}</span>
      <span className="text-muted-foreground">{online === 1 ? 'person online' : 'people online'}</span>
    </div>
  )
}
