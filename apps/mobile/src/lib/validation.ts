import type { Customer } from '@/lib/api/types';

// Mirrors the web app's checkout and enquiry models so errors appear before a round trip.
// The server repeats every check and remains authoritative.
export type Errors<T> = Partial<Record<keyof T, string>>;

export const isEmail = (value: string) => value.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
export const isPhone = (value: string) => { const digits = value.replace(/\D/g, '').length; return digits >= 7 && digits <= 15; };
export const isStrongPassword = (value: string) => value.length >= 8 && value.length <= 72 &&
  [/[a-z]/.test(value) && /[A-Z]/.test(value), /\d/.test(value), /[^a-zA-Z0-9]/.test(value)].filter(Boolean).length >= 2;
/** Keeps only characters a field can contain, so pasted text cannot smuggle letters into numbers. */
export const digitsOnly = (value: string) => value.replace(/\D/g, '');
export const phoneChars = (value: string) => value.replace(/[^\d+\s-]/g, '');

export const customerLimits: Record<keyof Customer, number> = {
  fullName: 120, email: 254, phone: 20, addressLine1: 200, addressLine2: 200,
  city: 100, state: 100, postalCode: 6, country: 60, deliveryNote: 500,
};

export function validateCustomer(c: Customer): Errors<Customer> {
  const e: Errors<Customer> = {};
  if (!c.fullName.trim()) e.fullName = 'Enter your full name.';
  if (!c.email.trim()) e.email = 'Enter your email address.';
  else if (!isEmail(c.email)) e.email = 'Enter a valid email address.';
  if (!c.phone.trim()) e.phone = 'Enter your phone number.';
  else if (!isPhone(c.phone)) e.phone = 'Enter a valid phone number.';
  if (!c.addressLine1.trim()) e.addressLine1 = 'Enter your address.';
  if (!c.city.trim()) e.city = 'Enter your city.';
  if (!c.state.trim()) e.state = 'Enter your state.';
  if (!/^\d{6}$/.test(c.postalCode.trim())) e.postalCode = 'Enter a valid 6-digit pincode.';
  return e;
}

export interface Enquiry { name: string; email: string; phone: string; message: string }
export function validateEnquiry(v: Enquiry): Errors<Enquiry> {
  const e: Errors<Enquiry> = {};
  if (!v.name.trim()) e.name = 'Enter your name.';
  if (!isEmail(v.email)) e.email = 'Enter a valid email address.';
  if (v.phone.trim() && !isPhone(v.phone)) e.phone = 'Enter a valid phone number, or leave it blank.';
  const length = v.message.trim().length;
  if (length < 10) e.message = 'Write at least 10 characters.';
  else if (length > 3000) e.message = 'Keep your message under 3,000 characters.';
  return e;
}
