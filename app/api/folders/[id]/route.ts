import { NextResponse } from 'next/server'
import { isSameOrigin, jsonError, withUser } from '@/lib/api'
import { r2 } from '@/lib/cloudflare'
import { db } from '@/lib/db'
import { isUuid } from '@/lib/security'

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return jsonError('Forbidden.', 403)
  return withUser(async (user) => {
    const { id } = await params
    if (!isUuid(id)) return jsonError('Invalid folder.', 400)
    const sql = await db()

    const owned = await sql`SELECT 1 FROM folders WHERE id = ${id} AND user_id = ${user.id}`
    if (owned.length === 0) return jsonError('Folder not found.', 404)

    const blobs = await sql<{ pathname: string }>`WITH RECURSIVE tree AS (
        SELECT id FROM folders WHERE id = ${id} AND user_id = ${user.id}
        UNION ALL
        SELECT f.id FROM folders f JOIN tree t ON f.parent_id = t.id WHERE f.user_id = ${user.id}
      ) SELECT pathname FROM files WHERE user_id = ${user.id} AND folder_id IN (SELECT id FROM tree)`

    const pathnames = blobs.map((row) => row.pathname)
    if (pathnames.length > 0) {
      const bucket = await r2()
      for (let i = 0; i < pathnames.length; i += 500) {
        await bucket.delete(pathnames.slice(i, i + 500))
      }
    }
    await sql`DELETE FROM folders WHERE id = ${id} AND user_id = ${user.id}`
    return NextResponse.json({ ok: true })
  })
}
