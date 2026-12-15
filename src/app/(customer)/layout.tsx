import Link from 'next/link'
import { Logo } from '@/components/layout/logo'
import { Container } from '@/components/ui/container'

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return <>
    <a href="#customer-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
    <header className="border-b border-line bg-ivory"><Container className="flex min-h-24 items-center justify-between gap-5 py-5"><Logo /><Link href="/collections/all" className="inline-flex min-h-11 items-center text-sm text-gold-ink underline-offset-4 hover:underline">Back to shop</Link></Container></header>
    <main id="customer-main" className="flex-1">{children}</main>
    <footer className="border-t border-line py-6 text-center text-xs text-muted">Sanjay Kohlu Wale India Private Limited</footer>
  </>
}
