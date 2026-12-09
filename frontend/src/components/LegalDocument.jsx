import { Link } from 'react-router-dom'
import { COMPANY } from '../utils/legalConfig'
import { termsSections, privacySections } from '../content/legal'

export const getSections = (doc) => (doc === 'privacy' ? privacySections(COMPANY) : termsSections(COMPANY))

const linkClass = 'mt-3 inline-block font-semibold text-navy underline hover:text-accent-dark'

function Block({ item, compact }) {
  if (Array.isArray(item)) {
    return (
      <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-accent-dark">
        {item.map((li) => <li key={li}>{li}</li>)}
      </ul>
    )
  }
  if (item && typeof item === 'object') {
    // Inside the sign-up popup, internal links open in a new tab so the form is never lost
    if (item.to && !compact) return <Link to={item.to} className={linkClass}>{item.label}</Link>
    return <a href={item.to || item.href} target="_blank" rel="noopener noreferrer" className={linkClass}>{item.label}</a>
  }
  return <p className="mt-3">{item}</p>
}

export default function LegalDocument({ doc, compact = false }) {
  const sections = getSections(doc)
  return (
    <div className={`text-gray-700 ${compact ? 'text-sm leading-relaxed' : 'text-[15px] leading-relaxed'}`}>
      {sections.map((s, i) => (
        <section key={s.title} id={`${doc}-${i + 1}`} className={`scroll-mt-28 ${i > 0 ? 'mt-8' : ''}`}>
          <h2 className={`font-extrabold tracking-tight text-navy ${compact ? 'text-base' : 'text-xl'}`}>
            {i + 1}. {s.title}
          </h2>
          {s.body.map((item, j) => <Block key={j} item={item} compact={compact} />)}
        </section>
      ))}
    </div>
  )
}