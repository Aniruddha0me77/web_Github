import { del, head } from '@vercel/blob'
import { NextResponse } from 'next/server'
import { cleanName, jsonError, requireBlobToken, withUser } from '@/lib/api'
import { db } from '@/lib/db'
import { isUuid } from '@/lib/security'

export async function POST(request: Request) {
  return withUser(async (user) => {
    requireBlobToken()
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
    const pathname = typeof body?.pathname === 'string' ? body.pathname : ''
    const name = cleanName(body?.name, 255)
    const folderId = body?.folderId ?? null

    if (!pathname.startsWith(`users/${user.id}/`) || pathname.includes('..')) {
      return jsonError('Invalid upload.', 400)
    }
    if (!name) return jsonError('Invalid file name.', 400)
    if (folderId !== null && !isUuid(folderId)) return jsonError('Invalid folder.', 400)

    const sql = await db()
    if (folderId) {
      const owned = await sql`SELECT 1 FROM folders WHERE id = ${folderId} AND user_id = ${user.id}`
      if (owned.length === 0) {
        await del(pathname).catch(() => {})
        return jsonError('Folder not found.', 404)
      }
    }

    const blob = await head(pathname).catch(() => null)
    if (!blob) return jsonError('Uploaded file not found in storage.', 404)

    const rows = await sql`INSERT INTO files (user_id, folder_id, name, pathname, size, content_type)
      VALUES (${user.id}, ${folderId}, ${name}, ${blob.pathname}, ${blob.size},
        ${blob.contentType || 'application/octet-stream'})
      ON CONFLICT (pathname) DO NOTHING
      RETURNING id, name, size::float8 AS size, content_type, created_at`
    if (rows.length === 0) return jsonError('File already registered.', 409)
    return NextResponse.json(rows[0], { status: 201 })
  })
}
