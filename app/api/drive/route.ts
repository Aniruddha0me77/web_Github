import { NextResponse, type NextRequest } from 'next/server'
import { jsonError, withUser } from '@/lib/api'
import { db } from '@/lib/db'
import { isUuid } from '@/lib/security'

type FolderRow = { id: string; name: string; created_at: number; item_count: number }
type FileRow = { id: string; name: string; size: number; content_type: string; created_at: number }

export async function GET(request: NextRequest) {
  return withUser(async (user) => {
    const folderParam = request.nextUrl.searchParams.get('folder')
    const folderId = folderParam && folderParam !== 'root' ? folderParam : null
    if (folderId && !isUuid(folderId)) return jsonError('Invalid folder.', 400)

    const sql = await db()
    let breadcrumbs: { id: string; name: string }[] = []

    if (folderId) {
      const trail = await sql<{ id: string; name: string }>`WITH RECURSIVE trail AS (
          SELECT id, name, parent_id, 0 AS depth FROM folders
          WHERE id = ${folderId} AND user_id = ${user.id}
          UNION ALL
          SELECT f.id, f.name, f.parent_id, t.depth + 1 FROM folders f
          JOIN trail t ON f.id = t.parent_id WHERE f.user_id = ${user.id}
        ) SELECT id, name FROM trail ORDER BY depth DESC`
      if (trail.length === 0) return jsonError('Folder not found.', 404)
      breadcrumbs = trail
    }

    const folders = await sql<FolderRow>`SELECT f.id, f.name, f.created_at,
        (SELECT count(*) FROM folders c WHERE c.parent_id = f.id)
        + (SELECT count(*) FROM files x WHERE x.folder_id = f.id) AS item_count
      FROM folders f
      WHERE f.user_id = ${user.id} AND f.parent_id IS ${folderId}
      ORDER BY lower(f.name)`
    const files = await sql<FileRow>`SELECT id, name, size, content_type, created_at
      FROM files WHERE user_id = ${user.id} AND folder_id IS ${folderId}
      ORDER BY created_at DESC`
    const usageRows = await sql<{ bytes: number; count: number }>`SELECT coalesce(sum(size), 0) AS bytes, count(*) AS count
      FROM files WHERE user_id = ${user.id}`

    return NextResponse.json({
      folderId,
      breadcrumbs,
      folders: folders.map((folder) => ({
        ...folder,
        created_at: new Date(Number(folder.created_at)).toISOString(),
        item_count: Number(folder.item_count),
      })),
      files: files.map((file) => ({
        ...file,
        size: Number(file.size),
        created_at: new Date(Number(file.created_at)).toISOString(),
      })),
      usage: {
        bytes: Number(usageRows[0]?.bytes ?? 0),
        count: Number(usageRows[0]?.count ?? 0),
      },
    })
  })
}
