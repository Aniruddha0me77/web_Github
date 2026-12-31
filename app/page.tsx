import { redirect } from 'next/navigation'
import { AuthPanel } from '@/components/auth/auth-panel'
import { BrandMark } from '@/components/brand-mark'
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
      <header className="mx-auto flex w-full max-w-6xl items-center px-5 py-6 md:px-8">
        <BrandMark />
      </header>

      <main className="flex flex-1 items-center justify-center px-5 pb-16">
        <section className="rise w-full max-w-md" aria-label="Sign in or create an account">
          <h1 className="sr-only">My Drive</h1>
          <AuthPanel />
        </section>
      </main>
    </div>
  )
}
