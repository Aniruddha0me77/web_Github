import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Manrope, Sora } from 'next/font/google'
import { FluidBackground } from '@/components/fluid-background'
import './globals.css'

const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope' })
const sora = Sora({ subsets: ['latin'], variable: '--font-sora' })

export const metadata: Metadata = {
  title: 'Private-Cloud',
  description:
    'A private cloud drive with Gmail verification, folders, uploads of any file type, in-browser previews and live presence.',
  generator: 'v0.app',
  icons: {
    icon: [
      { url: '/brand-favicon.ico', sizes: 'any' },
      { url: '/brand-icon-32.png', type: 'image/png', sizes: '32x32' },
      { url: '/brand-icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/brand-icon-512.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: [{ url: '/brand-apple-180.png', type: 'image/png', sizes: '180x180' }],
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#061320',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${manrope.variable} ${sora.variable} bg-background`}>
      <body className="min-h-dvh antialiased">
        <FluidBackground />
        <div aria-hidden="true" className="liquid-scrim" />
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
