'use client'

import { ChevronRight, FolderPlus, HardDrive, LogOut, Upload, X } from 'lucide-react'
import { useCallback, useRef, useState, type DragEvent, type FormEvent } from 'react'
import useSWR from 'swr'
import { signOut } from '@/app/actions/auth'
import { BrandMark } from '@/components/brand-mark'
import type { SessionUser } from '@/lib/session'
import { FileCard, FolderCard } from './drive-items'
import { FileViewer } from './file-viewer'
import { PresencePill } from './presence-pill'
import { fetchJson, formatBytes, type DriveFile, type DriveListing } from './types'
import { useUploads } from './use-uploads'

export function DriveShell({ user }: { user: SessionUser }) {
  const [folderId, setFolderId] = useState<string | null>(null)
  const [viewing, setViewing] = useState<DriveFile | null>(null)
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const key = `/api/drive?folder=${folderId ?? 'root'}`
  const { data, error, isLoading, mutate } = useSWR<DriveListing>(key, (url: string) =>
    fetchJson<DriveListing>(url),
  )
  const refresh = useCallback(() => void mutate(), [mutate])
  const { items: uploads, uploadFiles, clearFinished } = useUploads(user.id, refresh)

  const startUpload = (list: FileList | null) => {
    if (list && list.length > 0) void uploadFiles(Array.from(list), folderId)
  }

  const createFolder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const name = String(new FormData(form).get('name') ?? '').trim()
    if (!name) return
    try {
      await fetchJson('/api/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, parentId: folderId }),
      })
      setCreating(false)
      setNotice(null)
      refresh()
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not create folder.')
    }
  }

  const remove = async (url: string, label: string) => {
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return
    try {
      await fetchJson(url, { method: 'DELETE' })
      refresh()
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Delete failed.')
    }
  }

  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setDragging(false)
    startUpload(event.dataTransfer.files)
  }

  const isEmpty = data && data.folders.length === 0 && data.files.length === 0

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 px-3 pt-3 md:px-6">
        <div className="glass glass-strong mx-auto flex max-w-7xl flex-wrap items-center gap-3 rounded-2xl px-4 py-3">
          <BrandMark />
          <div className="ml-auto flex items-center gap-3">
            <PresencePill />
            <span className="hidden text-sm text-muted-foreground md:inline">
              {user.name}
            </span>
            <form action={signOut}>
              <button
                type="submit"
                className="flex h-9 items-center gap-2 rounded-xl px-3 text-sm font-medium hover:bg-muted"
              >
                <LogOut className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main
        className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-3 py-6 md:px-6"
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(event) => {
          if (event.currentTarget === event.target) setDragging(false)
        }}
        onDrop={onDrop}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-2">
            <nav aria-label="Folder path">
              <ol className="flex flex-wrap items-center gap-1 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => setFolderId(null)}
                    className="rounded-lg px-2 py-1 font-medium hover:bg-muted"
                  >
                    My drive
                  </button>
                </li>
                {data?.breadcrumbs.map((crumb) => (
                  <li key={crumb.id} className="flex items-center gap-1">
                    <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => setFolderId(crumb.id)}
                      className="max-w-40 truncate rounded-lg px-2 py-1 font-medium hover:bg-muted"
                    >
                      {crumb.name}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
            <h1 className="px-2 font-display text-3xl font-semibold text-balance">
              {data?.breadcrumbs.at(-1)?.name ?? `Welcome, ${user.name.split(' ')[0]}`}
            </h1>
            {data && (
              <p className="flex items-center gap-2 px-2 text-sm text-muted-foreground">
                <HardDrive className="size-4" aria-hidden="true" />
                {data.usage.count} files · {formatBytes(data.usage.bytes)} used
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCreating((value) => !value)}
              className="glass flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold"
            >
              <FolderPlus className="size-4" aria-hidden="true" />
              New folder
            </button>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:brightness-110"
            >
              <Upload className="size-4" aria-hidden="true" />
              Upload
            </button>
            <input
              ref={fileInput}
              type="file"
              multiple
              className="sr-only"
              aria-label="Choose files to upload"
              onChange={(event) => {
                startUpload(event.target.files)
                event.target.value = ''
              }}
            />
          </div>
        </div>

        {creating && (
          <form onSubmit={createFolder} className="glass flex flex-col gap-3 rounded-2xl p-4 sm:flex-row">
            <label htmlFor="folder-name" className="sr-only">
              Folder name
            </label>
            <input
              id="folder-name"
              name="name"
              autoFocus
              maxLength={80}
              required
              placeholder="Folder name"
              className="glass-input h-11 flex-1 rounded-xl px-3.5 text-base"
            />
            <button
              type="submit"
              className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground"
            >
              Create folder
            </button>
          </form>
        )}

        {(notice || error) && (
          <p role="alert" className="rounded-xl bg-destructive/15 px-4 py-3 text-sm text-destructive">
            {notice ?? error?.message}
          </p>
        )}

        {uploads.length > 0 && (
          <section aria-label="Uploads" className="glass flex flex-col gap-2 rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Uploads</h2>
              <button
                type="button"
                onClick={clearFinished}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" /> Clear finished
              </button>
            </div>
            <ul className="flex flex-col gap-2">
              {uploads.map((item) => (
                <li key={item.key} className="flex flex-col gap-1">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate">{item.name}</span>
                    <span
                      className={
                        item.status === 'error' ? 'text-destructive' : 'text-muted-foreground'
                      }
                    >
                      {item.status === 'error'
                        ? item.error
                        : item.status === 'done'
                          ? 'Done'
                          : `${Math.round(item.progress)}%`}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div
          className={`relative flex-1 rounded-3xl transition ${dragging ? 'outline-2 outline-offset-4 outline-dashed outline-primary' : ''}`}
        >
          {isLoading && <p className="px-2 text-sm text-muted-foreground">Loading your files…</p>}

          {isEmpty && (
            <div className="glass flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center">
              <Upload className="size-8 text-primary" aria-hidden="true" />
              <p className="font-display text-xl font-semibold">This folder is empty</p>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                Drop files anywhere on this page, or use Upload. Any file type works.
              </p>
            </div>
          )}

          {data && data.folders.length > 0 && (
            <section aria-label="Folders" className="mb-6 flex flex-col gap-3">
              <h2 className="px-2 text-sm font-semibold text-muted-foreground">Folders</h2>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {data.folders.map((folder) => (
                  <FolderCard
                    key={folder.id}
                    folder={folder}
                    onOpen={() => setFolderId(folder.id)}
                    onDelete={() =>
                      remove(`/api/folders/${folder.id}`, `folder "${folder.name}" and everything in it`)
                    }
                  />
                ))}
              </ul>
            </section>
          )}

          {data && data.files.length > 0 && (
            <section aria-label="Files" className="flex flex-col gap-3">
              <h2 className="px-2 text-sm font-semibold text-muted-foreground">Files</h2>
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {data.files.map((file) => (
                  <FileCard
                    key={file.id}
                    file={file}
                    onOpen={() => setViewing(file)}
                    onDelete={() => remove(`/api/files/${file.id}`, `"${file.name}"`)}
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>

      {viewing && <FileViewer file={viewing} onClose={() => setViewing(null)} />}
    </div>
  )
}
