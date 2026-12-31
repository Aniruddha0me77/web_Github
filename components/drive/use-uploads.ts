'use client'

import { useCallback, useState } from 'react'

export type UploadItem = {
  key: string
  name: string
  progress: number
  status: 'uploading' | 'done' | 'error'
  error?: string
}

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024

function sendFile(file: File, folderId: string | null, onProgress: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const form = new FormData()
    form.append('file', file)
    form.append('name', file.name)
    if (folderId) form.append('folderId', folderId)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/upload')
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.min(99, (event.loaded / event.total) * 100))
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve()
        return
      }
      let message = 'Upload failed.'
      try {
        const data = JSON.parse(xhr.responseText) as { error?: string }
        if (data.error) message = data.error
      } catch {
        // keep the generic message
      }
      reject(new Error(message))
    }
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection and try again.'))
    xhr.send(form)
  })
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
          if (file.size > MAX_UPLOAD_BYTES) {
            patch(key, {
              status: 'error',
              error: 'Larger than 100 MB. Free hosting does not allow bigger files.',
            })
            return
          }
          try {
            await sendFile(file, folderId, (percent) => patch(key, { progress: percent }))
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
