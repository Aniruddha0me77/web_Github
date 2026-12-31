import { NextResponse } from 'next/server'
import { cleanName, isSameOrigin, jsonError, withUser } from '@/lib/api'
import { db } from '@/lib/db'
import { isUuid } from '@/lib/security'

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Forbidden.', 403)
  return withUser(async (user) => {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
    const name = cleanName(body?.name, 80)
    const parentId = body?.parentId ?? null
    if (!name) return jsonError('Folder name must be 1–80 characters.', 400)
    if (parentId !== null && !isUuid(parentId)) return jsonError('Invalid parent folder.', 400)

    const sql = await db()
    if (parentId) {
      const owned = await sql`SELECT 1 FROM folders WHERE id = ${parentId} AND user_id = ${user.id}`
      if (owned.length === 0) return jsonError('Parent folder not found.', 404)
    }
    const duplicate = await sql`SELECT 1 FROM folders WHERE user_id = ${user.id}
      AND parent_id IS ${parentId} AND lower(name) = lower(${name})`
    if (duplicate.length > 0) return jsonError('A folder with that name already exists here.', 409)

    const id = crypto.randomUUID()
    const createdAt = Date.now()
    await sql`INSERT INTO folders (id, user_id, parent_id, name, created_at)
      VALUES (${id}, ${user.id}, ${parentId}, ${name}, ${createdAt})`
    return NextResponse.json(
      { id, name, created_at: new Date(createdAt).toISOString() },
      { status: 201 },
    )
  })
}
