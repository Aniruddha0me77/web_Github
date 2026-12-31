import { del } from '@vercel/blob'
import { NextResponse } from 'next/server'
import { jsonError, requireBlobToken, withUser } from '@/lib/api'
import { db } from '@/lib/db'
import { isUuid } from '@/lib/security'

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return withUser(async (user) => {
    requireBlobToken()
    const { id } = await params
    if (!isUuid(id)) return jsonError('Invalid file.', 400)
    const sql = await db()
    const rows = await sql`SELECT pathname FROM files WHERE id = ${id} AND user_id = ${user.id}`
    if (rows.length === 0) return jsonError('File not found.', 404)
    await del(rows[0].pathname as string)
    await sql`DELETE FROM files WHERE id = ${id} AND user_id = ${user.id}`
    return NextResponse.json({ ok: true })
  })
}
