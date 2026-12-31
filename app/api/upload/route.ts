import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { NextResponse } from 'next/server'
import { jsonError, requireBlobToken, withUser } from '@/lib/api'

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 * 1024

export async function POST(request: Request) {
  return withUser(async (user) => {
    requireBlobToken()
    const body = (await request.json()) as HandleUploadBody
    try {
      const result = await handleUpload({
        body,
        request,
        onBeforeGenerateToken: async (pathname) => {
          if (!pathname.startsWith(`users/${user.id}/`) || pathname.includes('..')) {
            throw new Error('Upload path not allowed.')
          }
          return {
            addRandomSuffix: true,
            maximumSizeInBytes: MAX_UPLOAD_BYTES,
            tokenPayload: JSON.stringify({ userId: user.id }),
          }
        },
        onUploadCompleted: async () => {},
      })
      return NextResponse.json(result)
    } catch (error) {
      return jsonError(error instanceof Error ? error.message : 'Upload rejected.', 400)
    }
  })
}
