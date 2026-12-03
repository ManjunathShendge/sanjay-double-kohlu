'use server'

import type { EnquiryState } from './enquiry-model'
import { submitEnquiry } from './server/enquiries'

export async function submitEnquiryAction(previous: EnquiryState, formData: FormData) {
  return submitEnquiry(previous, formData)
}
