import { NextResponse, type NextRequest } from 'next/server'
import { jsonError, withUser } from '@/lib/api'
import { db } from '@/lib/db'
import { isUuid } from '@/lib/security'

export async function GET(request: NextRequest) {
  return withUser(async (user) => {
    const folderParam = request.nextUrl.searchParams.get('folder')
    const folderId = folderParam && folderParam !== 'root' ? folderParam : null
    if (folderId && !isUuid(folderId)) return jsonError('Invalid folder.', 400)

    const sql = await db()
    let breadcrumbs: { id: string; name: string }[] = []

    if (folderId) {
      const trail = await sql`WITH RECURSIVE trail AS (
          SELECT id, name, parent_id, 0 AS depth FROM folders
          WHERE id = ${folderId} AND user_id = ${user.id}
          UNION ALL
          SELECT f.id, f.name, f.parent_id, t.depth + 1 FROM folders f
          JOIN trail t ON f.id = t.parent_id WHERE f.user_id = ${user.id}
        ) SELECT id, name FROM trail ORDER BY depth DESC`
      if (trail.length === 0) return jsonError('Folder not found.', 404)
      breadcrumbs = trail as { id: string; name: string }[]
    }

    const folders = await sql`SELECT f.id, f.name, f.created_at,
        (SELECT count(*)::int FROM folders c WHERE c.parent_id = f.id)
        + (SELECT count(*)::int FROM files x WHERE x.folder_id = f.id) AS item_count
      FROM folders f
      WHERE f.user_id = ${user.id} AND f.parent_id IS NOT DISTINCT FROM ${folderId}
      ORDER BY lower(f.name)`
    const files = await sql`SELECT id, name, size::float8 AS size, content_type, created_at
      FROM files WHERE user_id = ${user.id} AND folder_id IS NOT DISTINCT FROM ${folderId}
      ORDER BY created_at DESC`
    const usage = await sql`SELECT coalesce(sum(size), 0)::float8 AS bytes, count(*)::int AS count
      FROM files WHERE user_id = ${user.id}`

    return NextResponse.json({
      folderId,
      breadcrumbs,
      folders,
      files,
      usage: usage[0],
    })
  })
}
