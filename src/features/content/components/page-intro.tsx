import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { Container } from '@/components/ui/container'
export function PageIntro({ title, eyebrow, description }: { title: string; eyebrow: string; description: string }) {
  return <><Container><nav aria-label="Breadcrumb" className="flex items-center gap-2 py-5 text-xs text-muted"><Link href="/" className="hover:text-navy">Home</Link><ChevronRight aria-hidden className="size-3" /><span aria-current="page">{title}</span></nav></Container><section className="bg-navy-ink py-16 text-white md:py-24"><Container><p className="text-xs uppercase tracking-[0.28em] text-gold-light">{eyebrow}</p><h1 className="mt-5 font-display text-6xl font-light md:text-8xl">{title}</h1><p className="mt-6 max-w-xl text-base font-light leading-relaxed text-white/80">{description}</p></Container></section></>
}
