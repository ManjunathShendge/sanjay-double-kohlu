'use client'
import { useState } from 'react'
import { Search } from 'lucide-react'
import { faqGroups } from '../faqs'
export function FaqList() {
 const [query, setQuery] = useState('')
 const groups = faqGroups.map(g => ({...g, items:g.items.filter(i => `${i.question} ${i.answer}`.toLowerCase().includes(query.trim().toLowerCase()))})).filter(g=>g.items.length)
 return <div><label htmlFor="faq-search" className="mb-3 block text-sm text-navy">Search our answers</label><div className="relative"><Search aria-hidden className="absolute left-4 top-4 size-5 text-muted" /><input id="faq-search" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try pack sizes or delivery" className="h-13 w-full border border-line bg-surface pl-12 pr-4 text-base text-navy" /></div><p role="status" className="mt-3 text-xs text-muted">{groups.reduce((n,g)=>n+g.items.length,0)} answers</p>
 {groups.length ? groups.map(g=><section key={g.id} id={g.id} className="scroll-mt-48 pt-10"><h2 className="mb-4 font-display text-3xl text-navy">{g.title}</h2><div className="border-t border-line">{g.items.map(i=><details key={i.question} className="group border-b border-line py-2"><summary className="cursor-pointer py-4 pr-4 text-base text-navy">{i.question}</summary><p className="max-w-2xl pb-5 text-sm leading-relaxed text-muted">{i.answer}</p></details>)}</div></section>) : <div className="my-10 border border-line bg-surface p-8 text-center"><h2 className="font-display text-3xl text-navy">Let us try another question.</h2><p className="mt-3 text-sm text-muted">No answers match your search.</p><button type="button" onClick={()=>setQuery('')} className="mt-4 min-h-11 cursor-pointer text-sm text-gold-ink underline underline-offset-4">Clear search</button></div>}
 </div>
}
