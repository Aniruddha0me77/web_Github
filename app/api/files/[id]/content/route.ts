import type { NextRequest } from 'next/server'
import { jsonError, withUser } from '@/lib/api'
import { r2, type R2ObjectBody } from '@/lib/cloudflare'
import { db } from '@/lib/db'
import { isUuid } from '@/lib/security'

const INLINE_SAFE = /^(image\/(png|jpe?g|gif|webp|avif|bmp)|video\/|audio\/|application\/pdf|text\/plain)/

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withUser(async (user) => {
    const { id } = await params
    if (!isUuid(id)) return jsonError('Invalid file.', 400)

    const sql = await db()
    const rows = await sql<{ name: string; pathname: string; content_type: string; size: number }>`SELECT name, pathname, content_type, size FROM files
      WHERE id = ${id} AND user_id = ${user.id}`
    const file = rows[0]
    if (!file) return jsonError('File not found.', 404)

    const range = request.headers.get('range')
    const bucket = await r2()
    let object: R2ObjectBody | null = null
    try {
      object = await bucket.get(file.pathname, range ? { range: request.headers } : undefined)
    } catch {
      return jsonError('Requested range not available.', 416)
    }
    if (!object) return jsonError('File missing from storage.', 404)

    const wantsDownload = request.nextUrl.searchParams.get('download') === '1'
    const inline = !wantsDownload && INLINE_SAFE.test(file.content_type)
    const encodedName = encodeURIComponent(file.name)
    const totalSize = Number(object.size)

    const headers = new Headers({
      'Content-Type': inline ? file.content_type : 'application/octet-stream',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodedName}`,
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': 'bytes',
    })

    let status = 200
    if (range && object.range) {
      const start = object.range.offset
      const length = object.range.length
      status = 206
      headers.set('Content-Range', `bytes ${start}-${start + length - 1}/${totalSize}`)
      headers.set('Content-Length', String(length))
    } else {
      headers.set('Content-Length', String(totalSize))
    }

    return new Response(object.body, { status, headers })
  })
}
