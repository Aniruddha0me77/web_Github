'use client'

import { upload } from '@vercel/blob/client'
import { useCallback, useState } from 'react'
import { fetchJson } from './types'

export type UploadItem = {
  key: string
  name: string
  progress: number
  status: 'uploading' | 'done' | 'error'
  error?: string
}

export function useUploads(userId: string, onUploaded: () => void) {
  const [items, setItems] = useState<UploadItem[]>([])

  const patch = (key: string, next: Partial<UploadItem>) =>
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...next } : item)))

  const uploadFiles = useCallback(
    async (files: File[], folderId: string | null) => {
      const queued = files.map((file) => ({
        file,
        key: `${file.name}-${file.size}-${crypto.randomUUID()}`,
      }))
      setItems((current) => [
        ...queued.map(({ file, key }) => ({
          key,
          name: file.name,
          progress: 0,
          status: 'uploading' as const,
        })),
        ...current,
      ])

      await Promise.all(
        queued.map(async ({ file, key }) => {
          try {
            const safeName = file.name.replace(/[^\w.\- ]+/g, '_').slice(-120) || 'file'
            const blob = await upload(`users/${userId}/${safeName}`, file, {
              access: 'private',
              handleUploadUrl: '/api/upload',
              multipart: file.size > 50 * 1024 * 1024,
              contentType: file.type || undefined,
              onUploadProgress: ({ percentage }) => patch(key, { progress: percentage }),
            })
            await fetchJson('/api/files', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ pathname: blob.pathname, name: file.name, folderId }),
            })
            patch(key, { status: 'done', progress: 100 })
            onUploaded()
          } catch (error) {
            patch(key, {
              status: 'error',
              error: error instanceof Error ? error.message : 'Upload failed.',
            })
          }
        }),
      )
    },
    [userId, onUploaded],
  )

  const clearFinished = () => setItems((current) => current.filter((item) => item.status === 'uploading'))

  return { items, uploadFiles, clearFinished }
}
