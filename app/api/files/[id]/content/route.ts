import { get } from '@vercel/blob'
import type { NextRequest } from 'next/server'
import { jsonError, requireBlobToken, withUser } from '@/lib/api'
import { db } from '@/lib/db'
import { isUuid } from '@/lib/security'

const INLINE_SAFE = /^(image\/(png|jpe?g|gif|webp|avif|bmp)|video\/|audio\/|application\/pdf|text\/plain)/

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withUser(async (user) => {
    requireBlobToken()
    const { id } = await params
    if (!isUuid(id)) return jsonError('Invalid file.', 400)

    const sql = await db()
    const rows = await sql`SELECT name, pathname, content_type FROM files
      WHERE id = ${id} AND user_id = ${user.id}`
    const file = rows[0] as { name: string; pathname: string; content_type: string } | undefined
    if (!file) return jsonError('File not found.', 404)

    const range = request.headers.get('range')
    const result = await get(file.pathname, {
      access: 'private',
      headers: range ? { range } : undefined,
    })
    if (!result || result.statusCode !== 200) return jsonError('File missing from storage.', 404)

    const wantsDownload = request.nextUrl.searchParams.get('download') === '1'
    const inline = !wantsDownload && INLINE_SAFE.test(file.content_type)
    const encodedName = encodeURIComponent(file.name)
    const headers = new Headers({
      'Content-Type': inline ? file.content_type : 'application/octet-stream',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodedName}`,
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': 'bytes',
    })
    const contentRange = result.headers.get('content-range')
    const contentLength = result.headers.get('content-length')
    if (contentRange) headers.set('Content-Range', contentRange)
    if (contentLength) headers.set('Content-Length', contentLength)

    return new Response(result.stream, { status: contentRange ? 206 : 200, headers })
  })
}
