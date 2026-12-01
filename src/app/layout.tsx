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

export const metadata: Metadata = {
  title: {
    default: `${brand.name} | Kachi Ghani Mustard Oil, Cold-Pressed Oils & Desi Ghee`,
    template: `%s | ${brand.name}`,
  },
  description: brand.description,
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
