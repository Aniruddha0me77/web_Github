import { Pentagon } from 'lucide-react'

export function BrandMark() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="glass flex size-9 items-center justify-center rounded-xl">
        <Pentagon className="size-5 text-primary" aria-hidden="true" />
      </span>
      <span className="font-display text-lg font-semibold tracking-tight">My Drive</span>
    </span>
  )
}
