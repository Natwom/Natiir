// Plain strings are paragraphs, arrays are bullet lists, and { to, label } or { href, label } are links.

const contactBody = (c) => [
  `If you have a question about these documents, or want to use any of your rights, please get in touch.`,
  { to: '/contact', label: 'Open the Contact page' },
  ...(c.email ? [`Email: ${c.email}`] : []),
  ...(c.address ? [`Address: ${c.address}`] : []),
]

export const termsSections = (c) => [
  {
    title: 'About these Terms',
    body: [
      `These Terms and Conditions (“Terms”) apply to your use of NATIIR, the property platform operated by ${c.name} (“we”, “us”, “our”). By creating an account, or by using NATIIR, you agree to these Terms and to our Privacy Policy. If you do not agree, please do not use NATIIR.`,
      `NATIIR lets people in Kenya find, list, rent and buy property, contact each other, book viewings, keep records of tenancies and rent, and pay rent through M-Pesa.`,
    ],
  },
  {
    title: 'Who can use NATIIR',
    body: [
      [
        `You must be at least 18 years old and able to enter into a binding contract under the laws of Kenya.`,
        `The information you give us, including your name, email address and phone number, must be accurate and kept up to date.`,
        `You are responsible for keeping your password secret and for everything done through your account. Tell us promptly if you think someone else has used it.`,
        `When you sign up, you choose how you use NATIIR (for example buyer, tenant, landlord, agent, agency, property manager, developer or investor). Do not choose a role you do not genuinely hold. Administrator accounts are created by us only.`,
      ],
    ],
  },
  {
    title: 'What NATIIR is, and what it is not',
    body: [
      `NATIIR provides tools that connect people and help them manage property transactions. We are not an estate agent, landlord, tenant, lender or legal adviser, and we are not a party to any sale, lease or other agreement made between users. Any agreement is between the people who make it.`,
      [
        `Listings are created by users. We review listings before they are published, but this review is limited. It is not a guarantee that a listing is accurate, lawful, available or owned by the person who posted it.`,
        `A “verified” label means only that we reviewed the details or documents described at the time. It is not a guarantee about a person, a business or a property.`,
        `We do not inspect, value or guarantee any property.`,
      ],
    ],
  },
  {
    title: 'Listings',
    body: [
      `If you post a listing, you confirm that:`,
      [
        `you own the property, or you have the owner’s permission to advertise it;`,
        `the details, price, photos, videos and location are accurate and not misleading, and the photos show the actual property;`,
        `you have the right to upload the photos and videos you add;`,
        `the listing does not discriminate against anyone unlawfully; and`,
        `you will keep it up to date and take it down or update it when the property is no longer available.`,
      ],
      `We may approve, reject, edit, suspend or remove any listing. New listings, and later changes to a listing (including its photos, video or map location), may be reviewed before they appear or reappear. You decide the price and terms for your property, and you are responsible for them.`,
      `The map on a listing page shows an approximate location, not the exact point.`,
    ],
  },
  {
    title: 'Enquiries, viewings and staying safe',
    body: [
      `Use enquiries and viewing requests only for genuine interest in a property. The name, email address, phone number and message you include are visible to the person who posted the listing.`,
      `To protect yourself:`,
      [
        `see a property in person before you pay any money;`,
        `check that the person you deal with really owns, or has authority to let or sell, the property;`,
        `be careful with requests for advance payments, deposits or “booking fees”;`,
        `meet in safe places and, where you can, take someone with you; and`,
        `never share your M-Pesa PIN or password with anyone.`,
      ],
      `NATIIR will never ask for your M-Pesa PIN or password. To report a suspicious listing or user, please use the Contact page.`,
    ],
  },
  {
    title: 'Leases, tenants and rent records',
    body: [
      [
        `Landlords and owners can record leases, tenants (with or without a NATIIR account) and rent payments. You are responsible for the accuracy of the records you create.`,
        `If you record details about another person, you confirm that you are entitled to do so and that you will use them only to manage the tenancy.`,
        `Records, balances and receipts on NATIIR are provided for convenience. They are not a tenancy agreement, a legal notice or proof of title, and they do not replace a written agreement between landlord and tenant. Landlords and tenants must follow the laws that apply to their tenancy.`,
        `A payment recorded by a landlord is the landlord’s own statement. If you disagree with a record, raise it with the other person. We cannot resolve disputes between landlords and tenants.`,
        `Deposits are agreed between landlord and tenant. NATIIR does not hold deposits unless we clearly say so in the app.`,
      ],
    ],
  },
  {
    title: 'Payments',
    body: [
      [
        `Payments made through NATIIR are processed by Safaricom’s M-Pesa service. You approve each payment by entering your M-Pesa PIN on your own phone. We never see or store your PIN.`,
        `Check the amount and details before you approve any payment.`,
        `A payment counts as complete only after M-Pesa confirms it. Delays or failures can happen for reasons outside our control, such as network problems or M-Pesa availability.`,
        `If a fee applies to a payment, subscription or feature, we will show it before you pay.`,
        `Disagreements about rent, refunds or deposits are between the tenant and the landlord. If you think a payment was made by mistake or without your permission, contact us and Safaricom as soon as possible.`,
        `Rent paid outside NATIIR (for example in cash) and then recorded by a landlord is not processed by us.`,
      ],
    ],
  },
  {
    title: 'Acceptable use',
    body: [
      `You must not:`,
      [
        `post false, misleading, fraudulent or duplicate listings, or advertise property you have no right to advertise;`,
        `pretend to be another person, or misrepresent your role or verification status;`,
        `harass, threaten, discriminate against or defraud other people;`,
        `collect other users’ details for any purpose other than the one they were shared for, or send unsolicited marketing;`,
        `upload malware, or try to break, probe, overload or gain unauthorised access to NATIIR or to other people’s accounts;`,
        `copy or scrape NATIIR at scale without our written permission; or`,
        `use NATIIR for anything unlawful, including fraud or money laundering.`,
      ],
    ],
  },
  {
    title: 'Your content',
    body: [
      `You keep ownership of what you upload, such as listings, photos, videos and messages. You are responsible for it, and you promise that you have the right to share it.`,
      `You give us a non-exclusive, royalty-free licence to host, display, copy, resize and share your content on and in connection with NATIIR, so that we can run and promote the service. This licence ends when you remove the content, except for backup copies kept for a limited time.`,
      `If you believe something on NATIIR infringes your rights, tell us through the Contact page with the details, and we will review it.`,
    ],
  },
  {
    title: 'Our property',
    body: [
      `The NATIIR name, logo, design, software and the content we create belong to us or our licensors. You may not copy or reuse them without our permission, other than by using NATIIR as intended.`,
    ],
  },
  {
    title: 'Suspension and ending your account',
    body: [
      [
        `You can stop using NATIIR at any time. To have your account deleted, contact us through the Contact page.`,
        `We may suspend or close an account, or remove content, if you break these Terms, if we suspect fraud or abuse, if the law requires it, or to protect other users. Where it is reasonable to do so, we will tell you why.`,
        `Some information may be kept after your account is closed where the law requires it, or for legitimate record-keeping, as described in the Privacy Policy.`,
      ],
    ],
  },
  {
    title: 'Availability and changes to NATIIR',
    body: [
      `We try to keep NATIIR available, but we do not promise that it will be uninterrupted or free of errors. We may change, add or remove features from time to time.`,
    ],
  },
  {
    title: 'Disclaimers',
    body: [
      `To the fullest extent permitted by law, NATIIR is provided “as is”. We do not guarantee that listings are accurate, that people are who they say they are, that a property is available or suitable, or that a deal between users will be completed.`,
      `You are responsible for your own checks, including ownership, title, condition and legal compliance, before you pay or sign anything. Calculators, statistics and charts on NATIIR are illustrative only. Nothing on NATIIR is legal, financial or investment advice.`,
    ],
  },
  {
    title: 'Limitation of liability',
    body: [
      `To the extent the law allows, we are not liable for losses that arise from dealings between users, from inaccurate or misleading listings, or from your reliance on information on NATIIR. We are also not liable for indirect or consequential loss, loss of profit or loss of data.`,
      `Nothing in these Terms limits any liability that cannot be limited by law.`,
    ],
  },
  {
    title: 'Changes to these Terms',
    body: [
      `We may update these Terms from time to time. The date and version at the top of this page show when they last changed. If we make an important change, we will tell you, for example with a notice on NATIIR, and we may ask you to accept the new version. If you keep using NATIIR after a change takes effect, you accept it.`,
    ],
  },
  {
    title: 'Governing law',
    body: [
      `These Terms are governed by the laws of Kenya, and the courts of Kenya have jurisdiction over any dispute about them. We encourage you to contact us first, so that we can try to sort the problem out.`,
    ],
  },
  { title: 'Contact', body: contactBody(c) },
]

export const privacySections = (c) => [
  {
    title: 'Who we are',
    body: [
      `This Privacy Policy explains how ${c.name} (“we”, “us”, “our”) collects, uses, shares and protects personal data when you use NATIIR. We are the data controller for the personal data described here, and we handle it in line with the Data Protection Act, 2019 of Kenya.`,
      ...(c.address ? [`Our address: ${c.address}`] : []),
    ],
  },
  {
    title: 'The personal data we collect',
    body: [
      [
        `Account details: your full name, email address, phone number (if you give one), the roles you choose, and your password, which we store only in hashed (scrambled) form. We also record when you accepted our Terms and Privacy Policy, and which version.`,
        `Listings and media: titles, descriptions, prices, county, town and neighbourhood, map coordinates, amenities, and the photos and videos you upload.`,
        `Enquiries, viewings and messages: the messages you send about a property, the viewing times you request, and what you send us through the Contact page (name, email, phone and message).`,
        `Tenancy and rent records: when a landlord records a lease, the tenant’s name, phone and email (if given), rent, deposit, dates, notes, and payment records such as amount, date, method, reference and note.`,
        `Payment data: the phone number used for M-Pesa, the amount, purpose and status of a payment, and the M-Pesa receipt number. We do not see or store your M-Pesa PIN or any card details.`,
        `Verification information: if you apply to be verified, we record your application and our decision.`,
        `Technical data: our servers receive your IP address and details of your browser and device when you use NATIIR. We use these to keep the service secure and working.`,
      ],
    ],
  },
  {
    title: 'How we use your personal data',
    body: [
      [
        `To create and manage your account and to sign you in.`,
        `To review and publish listings, and show them to visitors.`,
        `To pass enquiries and viewing requests to the right person.`,
        `To record tenancies and rent, issue receipts and process M-Pesa payments.`,
        `To reply to your messages and give support.`,
        `To keep NATIIR safe: preventing fraud, abuse and spam, and enforcing our Terms.`,
        `To maintain and improve the service.`,
        `To meet our legal obligations.`,
      ],
      `We do not sell your personal data. We do not currently send marketing messages. We do not use your data to make automated decisions that significantly affect you.`,
    ],
  },
  {
    title: 'Why we may use it',
    body: [
      `We rely on one or more of the following: your consent; the need to provide the service you asked for (our contract with you); a legal obligation; and our legitimate interests in running and securing NATIIR, where these are not outweighed by your rights. You can withdraw your consent at any time, as explained below.`,
    ],
  },
  {
    title: 'Who we share it with',
    body: [
      [
        `Other users, as you direct. If you send an enquiry or request a viewing, the listing owner sees your name, email, phone (if given) and message. If a landlord links you to a lease, you and your landlord can both see the related rent records. Listings, photos and the approximate map location are public.`,
        `Service providers that help us run NATIIR, such as Safaricom (M-Pesa), our hosting and storage providers, OpenStreetMap (map tiles and place search) and Google Fonts (font files). Some of them receive technical data such as your IP address when your browser loads their content.`,
        `Authorities and advisers, where the law requires it, to respond to a valid legal request, to protect rights and safety, or to get professional advice.`,
        `A buyer or successor, if NATIIR is ever sold or merged. We would tell you first.`,
      ],
      `We ask our providers to protect personal data and to use it only for the service they give us. We do not sell personal data to anyone.`,
    ],
  },
  {
    title: 'Cookies and data stored on your device',
    body: [
      `NATIIR does not use advertising or analytics cookies. It stores a few items in your browser’s local storage: your sign-in token (so you stay signed in), your list of saved properties, and your grid or list view preference.`,
      `Signing out removes the sign-in token. Clearing your browser data removes everything. Saved properties stay on your device, and we do not receive them unless you share a link that contains the listing numbers.`,
      `Map and font providers may use their own technical data when their content loads.`,
    ],
  },
  {
    title: 'How long we keep it',
    body: [
      `We keep personal data only for as long as we need it for the purposes above. Account data is kept while your account is active and for a limited time afterwards, for example to settle disputes, prevent fraud and meet legal and accounting duties. Payment and rent records may be kept longer where the law requires or for legitimate record-keeping.`,
      `Photos and videos are deleted when you remove them or the listing. We keep contact messages while we deal with your request and for a reasonable period afterwards.`,
    ],
  },
  {
    title: 'How we protect it',
    body: [
      [
        `Passwords are stored hashed, never in plain text.`,
        `Access is limited: you can see and manage only your own listings, leases and payments, and our administrators’ actions are logged.`,
        `We use encrypted connections to protect data in transit.`,
      ],
      `No system is completely secure, so please choose a strong password and keep it private. If a breach affects your personal data, we will tell you and the authorities as the law requires.`,
    ],
  },
  {
    title: 'Your rights',
    body: [
      `Under the Data Protection Act, 2019, you have the right to:`,
      [
        `be told how your personal data is used;`,
        `see the personal data we hold about you;`,
        `object to the use of your personal data;`,
        `ask us to correct personal data that is wrong or incomplete;`,
        `ask us to delete personal data, where there is no good reason for us to keep it;`,
        `receive your personal data in a portable format, where this applies; and`,
        `withdraw your consent at any time. This does not affect what we did before you withdrew it.`,
      ],
      `To use any of these rights, contact us through the Contact page. We may need to confirm who you are first, and we may have to keep some information where the law requires it.`,
      `If you are not happy with how we handle your data, please tell us first. You also have the right to complain to the Office of the Data Protection Commissioner of Kenya.`,
      { href: 'https://www.odpc.go.ke', label: 'Office of the Data Protection Commissioner (odpc.go.ke)' },
    ],
  },
  {
    title: 'Information about other people',
    body: [
      `If you give us someone else’s details, for example a tenant who has no NATIIR account, you confirm that you have a lawful reason to do so, that the details are accurate, and that you will use them only to manage the tenancy or enquiry. Those people have the same rights described in this policy.`,
    ],
  },
  {
    title: 'Children',
    body: [
      `NATIIR is for people aged 18 and over. We do not knowingly collect personal data from children. If you think a child has given us personal data, please contact us so that we can delete it.`,
    ],
  },
  {
    title: 'Transfers outside Kenya',
    body: [
      `Some of our service providers may store or process data outside Kenya. When that happens, we take the steps the Data Protection Act, 2019 requires to keep your data protected.`,
    ],
  },
  {
    title: 'Changes to this policy',
    body: [
      `We may update this policy from time to time. The date and version at the top of this page show when it last changed. If we make an important change, we will tell you, for example with a notice on NATIIR.`,
    ],
  },
  { title: 'Contact', body: contactBody(c) },
]