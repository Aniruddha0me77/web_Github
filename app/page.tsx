import { redirect } from 'next/navigation'
import { AuthPanel } from '@/components/auth/auth-panel'
import { getSessionUser } from '@/lib/session'

async function currentUser() {
  try {
    return await getSessionUser()
  } catch {
    return null
  }
}

export default async function HomePage() {
  if (await currentUser()) redirect('/drive')

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="flex flex-1 items-center justify-center px-5 pb-16">
        <section className="rise w-full max-w-md" aria-label="Sign in or create an account">
          <h1 className="sr-only">Private-Cloud</h1>
          <AuthPanel />
        </section>
      </main>
    </div>
  )
}
