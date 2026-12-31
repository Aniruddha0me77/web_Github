import { NextResponse } from 'next/server'
import { cleanName, isSameOrigin, jsonError, withUser } from '@/lib/api'
import { r2 } from '@/lib/cloudflare'
import { db } from '@/lib/db'
import { isUuid } from '@/lib/security'

// Cloudflare limits one request body to 100 MB on the free plan.
const MAX_UPLOAD_BYTES = 100 * 1024 * 1024

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Forbidden.', 403)
  return withUser(async (user) => {
    const form = await request.formData().catch(() => null)
    const file = form?.get('file')
    if (!form || !(file instanceof File)) return jsonError('Choose a file to upload.', 400)
    if (file.size > MAX_UPLOAD_BYTES) {
      return jsonError('This file is larger than 100 MB. Free hosting does not allow bigger files.', 413)
    }

    const name = cleanName(form.get('name') ?? file.name, 255) ?? cleanName(file.name, 255)
    if (!name) return jsonError('Invalid file name.', 400)

    const folderValue = form.get('folderId')
    const folderId = typeof folderValue === 'string' && folderValue.length > 0 ? folderValue : null
    if (folderId !== null && !isUuid(folderId)) return jsonError('Invalid folder.', 400)

    const sql = await db()
    if (folderId) {
      const owned = await sql`SELECT 1 FROM folders WHERE id = ${folderId} AND user_id = ${user.id}`
      if (owned.length === 0) return jsonError('Folder not found.', 404)
    }

    const safeName = name.replace(/[^\w.\- ]+/g, '_').slice(-120) || 'file'
    const pathname = `users/${user.id}/${crypto.randomUUID()}-${safeName}`
    const contentType = file.type || 'application/octet-stream'
    const bucket = await r2()
    await bucket.put(pathname, await file.arrayBuffer(), {
      httpMetadata: { contentType },
    })

    const id = crypto.randomUUID()
    const createdAt = Date.now()
    try {
      await sql`INSERT INTO files (id, user_id, folder_id, name, pathname, size, content_type, created_at)
        VALUES (${id}, ${user.id}, ${folderId}, ${name}, ${pathname}, ${file.size}, ${contentType}, ${createdAt})`
    } catch (error) {
      await bucket.delete(pathname).catch(() => {})
      throw error
    }

    return NextResponse.json(
      { id, name, size: file.size, content_type: contentType, created_at: new Date(createdAt).toISOString() },
      { status: 201 },
    )
  })
}
