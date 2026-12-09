import { useEffect } from 'react'
import LegalLayout from '../components/LegalLayout'

const CONTACT_EMAIL = 'privacy@natiir.co.ke' // TODO: replace with your real address

const sections = [
  {
    id: 'who-we-are',
    title: 'Who we are',
    content: [
      'NATIIR ("we", "us") operates an online property marketplace in Kenya. We are the data controller for the personal data described in this policy and process it in line with the Kenya Data Protection Act, 2019.',
    ],
  },
  {
    id: 'data-we-collect',
    title: 'Information we collect',
    content: [
      { list: [
        'Account details: full name, email address, phone number (optional), password (stored only in hashed form) and the roles you choose.',
        'Profile and listing content: property details, photos, descriptions, reviews and messages you send through the Platform.',
        'Payment information: M-Pesa phone number, transaction references and amounts. We do not store your M-Pesa PIN.',
        'Usage and device data: IP address, browser type, pages viewed and actions taken, collected through logs and cookies.',
        'Verification documents: where you apply to be a verified agent, agency or landlord, we may collect documents such as ID or business registration details.',
      ] },
    ],
  },
  {
    id: 'how-we-use',
    title: 'How we use your information',
    content: [
      { list: [
        'to create and manage your account and let you search, list, enquire and book viewings;',
        'to process rent and other payments and issue receipts;',
        'to connect you with other users, for example by sharing your name and contact details with an owner you enquire about;',
        'to review listings, prevent fraud and keep the Platform safe;',
        'to send service messages such as verification, receipts and security alerts;',
        'to improve the Platform and, where you have agreed, send updates and offers;',
        'to comply with legal obligations.',
      ] },
    ],
  },
  {
    id: 'legal-basis',
    title: 'Our lawful basis',
    content: [
      'We process personal data where it is necessary to perform our contract with you, where you have given consent (which you may withdraw at any time), where we have a legitimate interest in running and securing the Platform, or where the law requires it.',
    ],
  },
  {
    id: 'sharing',
    title: 'Who we share it with',
    content: [
      'We do not sell your personal data. We share it only with:',
      { list: [
        'other users, to the extent needed for an enquiry, viewing or tenancy you start;',
        'payment providers such as Safaricom (M-Pesa) to process transactions;',
        'service providers who host our systems, send emails or SMS, or help us analyse usage, under contracts that require them to protect your data;',
        'regulators, courts or law enforcement where we are legally required to do so.',
      ] },
    ],
  },
  {
    id: 'transfers',
    title: 'International transfers',
    content: [
      'Some of our service providers may store or process data outside Kenya. Where this happens, we take steps to make sure your data remains protected, in line with the Data Protection Act.',
    ],
  },
  {
    id: 'retention',
    title: 'How long we keep your data',
    content: [
      'We keep personal data for as long as your account is active and as needed to provide the service. After you close your account we keep only what we must for legal, tax, accounting or fraud-prevention purposes (for example payment records), then delete or anonymise it.',
    ],
  },
  {
    id: 'security',
    title: 'Security',
    content: [
      'We use measures such as encrypted connections, hashed passwords and access controls to protect your data. No system is completely secure, so please use a strong, unique password and keep it private.',
    ],
  },
  {
    id: 'cookies',
    title: 'Cookies',
    content: [
      'We use cookies and similar technologies to keep you signed in, remember your preferences and understand how the Platform is used. You can control cookies through your browser settings, although parts of the Platform may not work properly without them.',
    ],
  },
  {
    id: 'rights',
    title: 'Your rights',
    content: [
      'Under the Data Protection Act, 2019 you have the right to:',
      { list: [
        'be informed about how your data is used;',
        'access the personal data we hold about you;',
        'ask us to correct inaccurate or incomplete data;',
        'ask us to delete your data, where we have no lawful reason to keep it;',
        'object to or restrict certain processing, including direct marketing;',
        'withdraw consent at any time, and request a portable copy of your data.',
      ] },
      `To exercise any of these rights, email ${CONTACT_EMAIL}. If you are not satisfied with our response, you can complain to the Office of the Data Protection Commissioner (ODPC) in Kenya.`,
    ],
  },
  {
    id: 'children',
    title: 'Children',
    content: [
      'NATIIR is for people aged 18 and over. We do not knowingly collect personal data from children. If you believe a child has given us data, please contact us and we will delete it.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    content: [
      'We may update this policy from time to time. If changes are significant we will notify you on the Platform or by email. The date at the top shows when it was last updated.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact us',
    content: [`Questions about privacy? Email us at ${CONTACT_EMAIL}.`],
  },
]

export default function Privacy() {
  useEffect(() => {
    document.title = 'Privacy Policy | NATIIR'
    window.scrollTo(0, 0)
  }, [])

  return (
    <LegalLayout
      title="Privacy Policy"
      updated="26 November 2026"
      intro="Your privacy matters to us. This policy explains what personal data NATIIR collects, why we collect it and the choices you have."
      sections={sections}
      other={{ to: '/terms', label: 'Terms and Conditions' }}
    />
  )
}