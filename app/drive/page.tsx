import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { DriveShell } from '@/components/drive/drive-shell'
import { ConfigError } from '@/lib/db'
import { getSessionUser } from '@/lib/session'

export const metadata: Metadata = { title: 'Private-Cloud' }

export default async function DrivePage() {
  let user
  try {
    user = await getSessionUser()
  } catch (error) {
    if (error instanceof ConfigError) redirect('/')
    throw error
  }
  if (!user) redirect('/')
  return <DriveShell user={user} />
}
