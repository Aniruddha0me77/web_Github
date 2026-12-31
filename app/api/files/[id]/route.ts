import { NextResponse } from 'next/server'
import { isSameOrigin, jsonError, withUser } from '@/lib/api'
import { r2 } from '@/lib/cloudflare'
import { db } from '@/lib/db'
import { isUuid } from '@/lib/security'

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return jsonError('Forbidden.', 403)
  return withUser(async (user) => {
    const { id } = await params
    if (!isUuid(id)) return jsonError('Invalid file.', 400)
    const sql = await db()
    const rows = await sql<{ pathname: string }>`SELECT pathname FROM files WHERE id = ${id} AND user_id = ${user.id}`
    if (rows.length === 0) return jsonError('File not found.', 404)
    const bucket = await r2()
    await bucket.delete(rows[0].pathname)
    await sql`DELETE FROM files WHERE id = ${id} AND user_id = ${user.id}`
    return NextResponse.json({ ok: true })
  })
}
