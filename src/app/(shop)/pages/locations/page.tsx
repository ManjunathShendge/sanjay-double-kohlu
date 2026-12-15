import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowDown, ArrowUpRight, ChevronRight, MapPin } from 'lucide-react'

import { Container } from '@/components/ui/container'
import { BranchDirectory } from '@/features/content/components/branch-directory'
import { getLocations } from '@/features/content/server/queries'

export const metadata: Metadata = {
  title: 'Our Locations',
  description: 'Find Sanjay Kohlu Wale India Private Limited branches across Delhi, with addresses, opening hours and Google Maps directions.',
  alternates: { canonical: '/pages/locations' },
}

export default async function LocationsPage() {
  const branches = await getLocations()
  return (
    <>
      <Container>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 py-5 text-xs text-muted">
          <Link href="/" className="inline-flex min-h-8 items-center hover:text-navy">Home</Link>
          <ChevronRight aria-hidden className="size-3" /><span aria-current="page">Our Locations</span>
        </nav>
      </Container>

      <section aria-labelledby="locations-title" className="overflow-hidden border-b border-line pb-12 pt-4 md:pb-16 md:pt-8">
        <Container className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
          <div className="py-2 lg:py-6">
            <p className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.24em] text-gold-ink">
              <span aria-hidden className="h-px w-8 bg-gold" />Rooted in Delhi
            </p>
            <h1 id="locations-title" className="mt-5 font-display text-[clamp(3.25rem,6.5vw,5.75rem)] font-light leading-[0.98] tracking-tight text-navy">
              A little closer<br />to <em className="text-gold-ink">home.</em>
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-muted">
              Your everyday favourites, right in your neighbourhood. Find a Sanjay Kohlu Wale India Private Limited location and come say hello.
            </p>
            <a href="#branches" className="mt-7 inline-flex min-h-12 items-center gap-5 rounded-btn bg-navy px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-navy-deep">
              Explore our locations<ArrowDown aria-hidden className="size-4" />
            </a>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
              <span className="flex items-center gap-2"><MapPin aria-hidden className="size-4 text-gold-ink" />{branches.length} locations</span>
              <span aria-hidden className="h-4 w-px bg-line" />
              <span>One familiar promise of purity.</span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-t-[8rem] rounded-b-card bg-navy-ink px-7 pb-7 pt-9 text-center sm:px-10 lg:rounded-t-[11rem]">
            <div aria-hidden className="pointer-events-none absolute inset-3 rounded-t-[7.5rem] rounded-b-card border border-gold/30 lg:rounded-t-[10.5rem]" />
            <p className="relative text-xs uppercase tracking-[0.25em] text-gold-light">From our neighbourhood to yours</p>
            <StorefrontIllustration />
            <p className="relative mt-1 font-display text-3xl text-ivory sm:text-4xl">Come for the purity.<br /><em className="text-gold-light">Stay for the tradition.</em></p>
            <p className="relative mt-4 text-xs uppercase tracking-[0.2em] text-white/70">Sanjay Kohlu Wale India Private Limited · Delhi</p>
          </div>
        </Container>
      </section>

      <section id="branches" aria-labelledby="directory-heading" className="scroll-mt-44 py-12 md:py-18">
        <Container><BranchDirectory branches={branches} /></Container>
      </section>

      <Container className="pb-16 md:pb-24">
        <div className="flex flex-col gap-6 border-y border-line py-8 sm:flex-row sm:items-center sm:justify-between md:py-10">
          <div className="flex items-start gap-4 sm:gap-5">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gold-soft text-gold-ink"><MapPin aria-hidden className="size-5" strokeWidth={1.5} /></span>
            <div><h2 className="font-display text-3xl text-navy">A little help before you visit?</h2><p className="mt-2 max-w-lg text-sm text-muted">Get in touch for opening hours, product availability or home delivery enquiries.</p></div>
          </div>
          <Link href="/pages/contact" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-6 rounded-btn border border-navy px-6 py-3 text-sm font-medium text-navy transition-colors hover:bg-navy hover:text-white">Contact us<ArrowUpRight aria-hidden className="size-4" /></Link>
        </div>
      </Container>
    </>
  )
}

/** Decorative shopfront illustration; not a depiction of a particular branch. */
function StorefrontIllustration() {
  return <svg viewBox="0 0 440 240" fill="none" aria-hidden="true" className="relative mx-auto my-4 w-full max-w-100 text-gold-light">
    <g stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
      <path d="M42 215H398M63 221H377" opacity=".4" />
      <path d="M96 208V88H344V208M87 208H353V215H87Z" />
      <path d="M89 55H351V88H89ZM101 62H339V81H101" opacity=".8" />
      <path d="M98 88L79 116H361L342 88M79 116V124Q93 139 107 124Q121 139 135 124Q149 139 163 124Q177 139 191 124Q205 139 219 124Q233 139 247 124Q261 139 275 124Q289 139 303 124Q317 139 331 124Q346 139 361 124V116" />
      {[113, 143, 173, 203, 233, 263, 293, 323].map((x, i) => <path key={x} d={`M${x} 88L${107 + i * 28} 116V124`} opacity=".5" />)}
      <path d="M115 145H181V196H115ZM259 145H325V196H259ZM195 208V145H245V208M220 145V208M213 172V182M227 172V182M115 174H181M259 174H325" />
      {[125, 146, 166, 270, 291, 311].map(x => <g key={x} opacity=".7"><path d={`M${x} 169V158L${x + 2} 155V151H${x + 7}V155L${x + 9} 158V169Z`} /><path d={`M${x - 1} 192V183H${x + 10}V192ZM${x} 180H${x + 9}V183H${x}Z`} /></g>)}
      <path d="M68 209V169M68 192Q43 186 48 169Q68 170 68 192M68 181Q89 171 84 155Q64 162 68 181M58 209L54 192H82L78 209Z" opacity=".7" />
      <path d="M373 209V173M373 194Q354 181 357 169Q378 174 373 194M373 184Q393 180 395 164Q373 163 373 184M363 209L359 194H387L383 209Z" opacity=".7" />
      <path d="M202 43H238M211 37H229M220 29V45M46 93H62M54 85V101M379 58H391M385 52V64" opacity=".5" />
    </g>
    <text x="220" y="76" textAnchor="middle" fill="currentColor" className="font-sans" fontSize="10" letterSpacing="2.5">SANJAY KOHLU WALE INDIA PRIVATE LIMITED</text>
  </svg>
}
