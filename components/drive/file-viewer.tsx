'use client'

import { Download, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { contentUrl, formatBytes, previewKind, type DriveFile } from './types'

export function FileViewer({ file, onClose }: { file: DriveFile; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const kind = previewKind(file.content_type)
  const src = contentUrl(file.id)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => event.target === dialogRef.current && onClose()}
      aria-label={`Preview of ${file.name}`}
      className="m-auto h-dvh max-h-none w-full max-w-none bg-transparent p-3 text-foreground backdrop:bg-background/80 backdrop:backdrop-blur-md md:p-8"
    >
      <div className="glass glass-strong mx-auto flex h-full max-w-6xl flex-col overflow-hidden rounded-3xl">
        <div className="flex items-center gap-3 border-b px-4 py-3 md:px-6">
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 className="truncate font-display text-base font-semibold">{file.name}</h2>
            <p className="text-xs text-muted-foreground">
              {file.content_type} · {formatBytes(file.size)}
            </p>
          </div>
          <a
            href={contentUrl(file.id, true)}
            className="flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:brightness-110"
          >
            <Download className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Download</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="flex size-10 items-center justify-center rounded-xl hover:bg-muted"
            aria-label="Close preview"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center p-4">
          {kind === 'image' && (
            <img src={src} alt={file.name} className="max-h-full max-w-full rounded-xl object-contain" />
          )}
          {kind === 'video' && (
            <video src={src} controls autoPlay playsInline className="max-h-full max-w-full rounded-xl">
              <track kind="captions" />
            </video>
          )}
          {kind === 'audio' && <audio src={src} controls autoPlay className="w-full max-w-xl" />}
          {(kind === 'pdf' || kind === 'text') && (
            <iframe src={src} title={file.name} className="size-full rounded-xl bg-foreground" />
          )}
          {!kind && (
            <div className="flex max-w-sm flex-col items-center gap-3 text-center">
              <p className="font-display text-lg font-semibold">No in-browser preview</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                This file type can&apos;t be shown safely in the browser. Download it to open it.
              </p>
            </div>
          )}
        </div>
      </div>
    </dialog>
  )
}
