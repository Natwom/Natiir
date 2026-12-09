const env = import.meta.env

// Optional details, read from frontend/.env. Nothing is invented: empty values are simply left out.
export const COMPANY = {
  name: (env.VITE_COMPANY_NAME || 'NATIIR').trim(),
  email: (env.VITE_CONTACT_EMAIL || '').trim(),
  address: (env.VITE_CONTACT_ADDRESS || '').trim(),
}

// Must match TERMS_VERSION in backend/app/core/legal.py
export const TERMS_VERSION = '2026-11-29'
export const LAST_UPDATED = '29 November 2026'

// Shows a yellow "draft" notice on the legal pages until you set VITE_LEGAL_REVIEWED=true
export const SHOW_DRAFT_NOTICE = env.VITE_LEGAL_REVIEWED !== 'true'