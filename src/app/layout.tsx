import type { Metadata } from 'next'
import { DM_Sans, Fraunces } from 'next/font/google'

import { brand } from '@/lib/config/brand'
import { MotionProvider } from '@/providers/motion-provider'

import './globals.css'

const fraunces = Fraunces({
  variable: '--font-fraunces',
  subsets: ['latin'],
  display: 'swap',
})

const dmSans = DM_Sans({
  variable: '--font-dm-sans',
  subsets: ['latin'],
  display: 'swap',
})

const title = `${brand.name} | Kachi Ghani Mustard Oil & Desi Ghee`
const description =
  'Shop kachi ghani mustard oil, cold-pressed oils and pure desi ghee from Sanjay Double Kohlu. Slow-pressed in a traditional kohlu, delivered across India.'

export const metadata: Metadata = {
  // Makes the share image and canonical URLs absolute.
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
  title: { default: title, template: `%s | ${brand.name}` },
  description,
  applicationName: brand.name,
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: brand.name,
    title,
    description,
  },
  twitter: { card: 'summary_large_image', title, description },
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en-IN" className={`${fraunces.variable} ${dmSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  )
}
