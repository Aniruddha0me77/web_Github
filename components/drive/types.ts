export type DriveFolder = { id: string; name: string; created_at: string; item_count: number }
export type DriveFile = {
  id: string
  name: string
  size: number
  content_type: string
  created_at: string
}
export type DriveListing = {
  folderId: string | null
  breadcrumbs: { id: string; name: string }[]
  folders: DriveFolder[]
  files: DriveFile[]
  usage: { bytes: number; count: number }
}

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error((data as { error?: string }).error ?? 'Request failed.')
  return data as T
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unit]}`
}

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export type PreviewKind = 'image' | 'video' | 'audio' | 'pdf' | 'text' | null

export function previewKind(contentType: string): PreviewKind {
  if (/^image\/(png|jpe?g|gif|webp|avif|bmp)$/.test(contentType)) return 'image'
  if (contentType.startsWith('video/')) return 'video'
  if (contentType.startsWith('audio/')) return 'audio'
  if (contentType === 'application/pdf') return 'pdf'
  if (contentType.startsWith('text/plain')) return 'text'
  return null
}

export const contentUrl = (id: string, download = false) =>
  `/api/files/${id}/content${download ? '?download=1' : ''}`
