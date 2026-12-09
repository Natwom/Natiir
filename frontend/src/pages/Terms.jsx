import { useEffect } from 'react'
import LegalLayout from '../components/LegalLayout'

const CONTACT_EMAIL = 'support@natiir.co.ke' // TODO: replace with your real address

const sections = [
  {
    id: 'acceptance',
    title: 'Acceptance of these Terms',
    content: [
      'By creating an account or using NATIIR (the "Platform"), you agree to these Terms and Conditions and to our Privacy Policy. If you do not agree, please do not use the Platform.',
      'You must be at least 18 years old and legally able to enter into a binding contract under the laws of Kenya.',
    ],
  },
  {
    id: 'what-we-do',
    title: 'What NATIIR is',
    content: [
      'NATIIR is an online marketplace that connects buyers, tenants, landlords, agents, agencies, property managers, developers and investors. We provide the technology for listing, searching, messaging, booking viewings and paying rent.',
      'Unless we say otherwise in writing, NATIIR is not a party to any sale, lease or other agreement made between users, and is not a real estate agent, valuer, lawyer or financial adviser.',
    ],
  },
  {
    id: 'accounts',
    title: 'Your account',
    content: [
      'You may hold more than one role on your account (for example buyer and landlord). You agree to:',
      { list: [
        'give accurate and current information when you register and keep it up to date;',
        'keep your password confidential and tell us at once if you suspect unauthorised access;',
        'accept responsibility for activity that happens under your account.',
      ] },
      'We may suspend or close accounts that give false information, break these Terms or put other users at risk.',
    ],
  },
  {
    id: 'listings',
    title: 'Listings and content',
    content: [
      'If you post a listing, photo, review or message, you confirm that:',
      { list: [
        'you own the property or are authorised by the owner to market it;',
        'the details, price and images are accurate and not misleading;',
        'you have the right to upload the content and it does not infringe anyone\'s rights;',
        'the listing complies with Kenyan law, including rules on land ownership and rental agreements.',
      ] },
      'You keep ownership of your content, but you give NATIIR a non-exclusive, royalty-free licence to host, display and promote it on the Platform and in our marketing for as long as it is live.',
      'We may review, edit, decline or remove any listing or content at our discretion, including content that is inaccurate, duplicated, offensive or unlawful.',
    ],
  },
  {
    id: 'conduct',
    title: 'Acceptable use',
    content: [
      'You agree not to:',
      { list: [
        'post fraudulent, fake or misleading listings, or ask other users for money outside agreed Platform processes under false pretences;',
        'harass, threaten or discriminate against any person;',
        'scrape, copy or resell Platform data without our written permission;',
        'upload malware, attempt to break security, or interfere with how the Platform works;',
        'use the Platform for money laundering or any other unlawful purpose.',
      ] },
    ],
  },
  {
    id: 'payments',
    title: 'Payments and M-Pesa',
    content: [
      'Where the Platform lets you pay rent or other amounts through M-Pesa, payments are processed through Safaricom and our payment partners. You are responsible for entering the correct phone number and amount.',
      'Receipts are issued on the Platform for successful payments. Refunds, if any, are governed by the agreement between you and the other party, unless an error was caused by the Platform, in which case contact us and we will investigate.',
      'Any NATIIR fees (such as listing or subscription fees) will be shown before you confirm payment. Fees may change with reasonable notice.',
    ],
  },
  {
    id: 'viewings',
    title: 'Viewings, visits and meetings',
    content: [
      'Please take sensible precautions when meeting other users: verify ownership documents, view properties in daylight where possible, and avoid paying deposits before you have verified the property and the person you are dealing with.',
      'NATIIR does not guarantee the identity, conduct or reliability of any user, even where a listing has been marked as reviewed or verified.',
    ],
  },
  {
    id: 'ip',
    title: 'Our intellectual property',
    content: [
      'The NATIIR name, logo, design, software and all Platform content we create belong to us or our licensors. You may not copy, modify or distribute them without our written consent.',
    ],
  },
  {
    id: 'disclaimer',
    title: 'Disclaimers',
    content: [
      'The Platform is provided "as is" and "as available". We do not promise that it will be uninterrupted or error-free, or that listings and information from users are accurate, complete or up to date.',
      'Nothing on the Platform is legal, financial or investment advice. You should carry out your own due diligence, including land searches and legal review, before buying, renting or investing.',
    ],
  },
  {
    id: 'liability',
    title: 'Limitation of liability',
    content: [
      'To the fullest extent allowed by Kenyan law, NATIIR is not liable for indirect or consequential loss, loss of profit, or loss arising from dealings between users.',
      'Where we are found liable to you, our total liability is limited to the fees you paid to NATIIR in the 12 months before the event giving rise to the claim. Nothing in these Terms excludes liability that cannot lawfully be excluded.',
    ],
  },
  {
    id: 'termination',
    title: 'Suspension and termination',
    content: [
      'You can close your account at any time by contacting us. We may suspend or terminate your access if you breach these Terms or if required by law. Sections that by their nature should survive termination (such as intellectual property, disclaimers and liability) will continue to apply.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to these Terms',
    content: [
      'We may update these Terms from time to time. If we make material changes we will notify you on the Platform or by email. Continuing to use NATIIR after the changes take effect means you accept them.',
    ],
  },
  {
    id: 'law',
    title: 'Governing law and disputes',
    content: [
      'These Terms are governed by the laws of Kenya. We encourage you to contact us first so we can try to resolve any dispute informally. If that fails, the courts of Kenya have jurisdiction.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact us',
    content: [`Questions about these Terms? Email us at ${CONTACT_EMAIL}.`],
  },
]

export default function Terms() {
  useEffect(() => {
    document.title = 'Terms and Conditions | NATIIR'
    window.scrollTo(0, 0)
  }, [])

  return (
    <LegalLayout
      title="Terms and Conditions"
      updated="26 November 2026"
      intro="Please read these Terms carefully. They explain the rules for using NATIIR, Kenya's property marketplace."
      sections={sections}
      other={{ to: '/privacy', label: 'Privacy Policy' }}
    />
  )
}