'use client'

import {
  Download,
  File,
  FileArchive,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  Folder,
  Trash2,
} from 'lucide-react'
import {
  contentUrl,
  formatBytes,
  formatDate,
  type DriveFile,
  type DriveFolder,
} from './types'

function iconFor(contentType: string) {
  if (contentType.startsWith('image/')) return FileImage
  if (contentType.startsWith('video/')) return FileVideo
  if (contentType.startsWith('audio/')) return FileAudio
  if (contentType.startsWith('text/') || contentType === 'application/pdf') return FileText
  if (/zip|rar|7z|tar|gzip/.test(contentType)) return FileArchive
  return File
}

const actionClass =
  'flex size-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground'

export function FolderCard({
  folder,
  onOpen,
  onDelete,
}: {
  folder: DriveFolder
  onOpen: () => void
  onDelete: () => void
}) {
  return (
    <li className="glass group flex items-center gap-3 rounded-2xl p-3 transition hover:-translate-y-0.5">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent">
          <Folder className="size-5 text-primary" aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-semibold">{folder.name}</span>
          <span className="text-xs text-muted-foreground">
            {folder.item_count} {folder.item_count === 1 ? 'item' : 'items'}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={onDelete}
        className={actionClass}
        aria-label={`Delete folder ${folder.name}`}
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
    </li>
  )
}

export function FileCard({
  file,
  onOpen,
  onDelete,
}: {
  file: DriveFile
  onOpen: () => void
  onDelete: () => void
}) {
  const Icon = iconFor(file.content_type)
  const isImage = /^image\/(png|jpe?g|gif|webp|avif)$/.test(file.content_type)

  return (
    <li className="glass flex flex-col overflow-hidden rounded-2xl transition hover:-translate-y-0.5">
      <button
        type="button"
        onClick={onOpen}
        className="flex aspect-[4/3] items-center justify-center bg-muted"
        aria-label={`Open ${file.name}`}
      >
        {isImage ? (
          <img
            src={contentUrl(file.id)}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <Icon className="size-10 text-primary" aria-hidden="true" />
        )}
      </button>
      <div className="flex items-center gap-1 p-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold" title={file.name}>
            {file.name}
          </span>
          <span className="text-xs text-muted-foreground">
            {formatBytes(file.size)} · {formatDate(file.created_at)}
          </span>
        </div>
        <a
          href={contentUrl(file.id, true)}
          className={actionClass}
          aria-label={`Download ${file.name}`}
        >
          <Download className="size-4" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={onDelete}
          className={actionClass}
          aria-label={`Delete ${file.name}`}
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  )
}
