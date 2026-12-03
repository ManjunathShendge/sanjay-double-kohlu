'use client'
import { useState } from 'react'
import { buttonClasses } from '@/components/ui/button'
const field = 'mt-2 min-h-12 w-full border border-line bg-surface px-4 py-3 text-base text-navy'
export function ContactForm() {
 const [previewed, setPreviewed] = useState(false)
 return <form onSubmit={event=>{event.preventDefault();setPreviewed(true)}} onChange={()=>setPreviewed(false)} className="border border-line bg-parchment/30 p-6 sm:p-9">
  <p className="text-xs uppercase tracking-[0.22em] text-gold-ink">Start a conversation</p><h2 className="mt-3 font-display text-4xl text-navy">How can we help?</h2><p id="form-notice" className="mt-4 text-sm leading-relaxed text-muted">This form is a preview. Your message will not be sent or saved.</p>
  <div className="mt-7 grid gap-5 sm:grid-cols-2"><label className="text-sm text-navy">Your name <span className="text-muted">(required)</span><input name="name" required maxLength={100} autoComplete="name" className={field} /></label><label className="text-sm text-navy">Email <span className="text-muted">(required)</span><input name="email" type="email" required maxLength={254} autoComplete="email" className={field} /></label></div>
  <label className="mt-5 block text-sm text-navy">Enquiry type<select name="topic" className={field}><option>Product question</option><option>Bulk & wholesale</option><option>Gifting</option><option>Other enquiry</option></select></label>
  <label className="mt-5 block text-sm text-navy">Your message <span className="text-muted">(required)</span><textarea name="message" required minLength={10} maxLength={3000} rows={5} className={`${field} resize-y`} placeholder="Tell us what you would like to know..." /></label>
  <button type="submit" aria-describedby="form-notice" className={buttonClasses('navy','lg','mt-6 w-full cursor-pointer sm:w-auto')}>Preview enquiry</button>
  <p role="status" className="mt-4 text-sm leading-relaxed text-navy">{previewed ? 'Your enquiry is ready to send when contact opens. Nothing has been sent or saved.' : ''}</p>
 </form>
}
