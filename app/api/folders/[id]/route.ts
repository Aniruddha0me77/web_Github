import { del } from '@vercel/blob'
import { NextResponse } from 'next/server'
import { jsonError, withUser } from '@/lib/api'
import { db } from '@/lib/db'
import { isUuid } from '@/lib/security'

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return withUser(async (user) => {
    const { id } = await params
    if (!isUuid(id)) return jsonError('Invalid folder.', 400)
    const sql = await db()

    const owned = await sql`SELECT 1 FROM folders WHERE id = ${id} AND user_id = ${user.id}`
    if (owned.length === 0) return jsonError('Folder not found.', 404)

    const blobs = await sql`WITH RECURSIVE tree AS (
        SELECT id FROM folders WHERE id = ${id} AND user_id = ${user.id}
        UNION ALL
        SELECT f.id FROM folders f JOIN tree t ON f.parent_id = t.id WHERE f.user_id = ${user.id}
      ) SELECT pathname FROM files WHERE user_id = ${user.id} AND folder_id IN (SELECT id FROM tree)`

    const pathnames = blobs.map((row) => row.pathname as string)
    if (pathnames.length > 0 && process.env.BLOB_READ_WRITE_TOKEN) {
      for (let i = 0; i < pathnames.length; i += 500) {
        await del(pathnames.slice(i, i + 500))
      }
    }
    await sql`DELETE FROM folders WHERE id = ${id} AND user_id = ${user.id}`
    return NextResponse.json({ ok: true })
  })
}
