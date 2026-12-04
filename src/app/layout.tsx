import type { Metadata } from 'next'
import { Cormorant_Garamond, Jost } from 'next/font/google'

import { brand } from '@/lib/config/brand'
import { MotionProvider } from '@/providers/motion-provider'

import './globals.css'

const cormorant = Cormorant_Garamond({
  variable: '--font-cormorant',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  display: 'swap',
})

const jost = Jost({
  variable: '--font-jost',
  subsets: ['latin'],
  display: 'swap',
})

const title = `${brand.name} | Kachi Ghani Mustard Oil & Desi Ghee`
const description =
  'Shop kachi ghani mustard oil, cold-pressed oils and pure desi ghee from Sanjay Double Kohlu Brand. Slow-pressed in a traditional kohlu, delivered across India.'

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
  // Until launch (NEXT_PUBLIC_SITE_LIVE=true), search engines are asked not to index anything.
  ...(process.env.NEXT_PUBLIC_SITE_LIVE === 'true' ? {} : { robots: { index: false, follow: false } }),
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en-IN" className={`${cormorant.variable} ${jost.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  )
}
