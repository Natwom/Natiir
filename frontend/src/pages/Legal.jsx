import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { FileText, Shield, Mail, AlertTriangle } from 'lucide-react'
import LegalDocument, { getSections } from '../components/LegalDocument'
import { LAST_UPDATED, TERMS_VERSION, SHOW_DRAFT_NOTICE } from '../utils/legalConfig'

const DOCS = {
  terms: { title: 'Terms and Conditions', Icon: FileText },
  privacy: { title: 'Privacy Policy', Icon: Shield },
}

function Toc({ doc, sections }) {
  return (
    <ol className="space-y-1 text-sm">
      {sections.map((s, i) => (
        <li key={s.title}>
          <a href={`#${doc}-${i + 1}`} className="block rounded-lg px-3 py-1.5 text-gray-600 hover:bg-gray-100 hover:text-navy">
            <span className="mr-2 text-gray-400">{i + 1}.</span>{s.title}
          </a>
        </li>
      ))}
    </ol>
  )
}

export default function Legal() {
  const { pathname } = useLocation()
  const doc = pathname.startsWith('/privacy') ? 'privacy' : 'terms'
  const other = doc === 'privacy' ? 'terms' : 'privacy'
  const { title, Icon } = DOCS[doc]
  const sections = getSections(doc)

  useEffect(() => {
    document.title = `${title} | NATIIR`
    window.scrollTo({ top: 0 })
  }, [title])

  return (
    <div>
      <section className="hero-bg text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-navy"><Icon size={24} /></span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight md:text-4xl">{title}</h1>
          <p className="mt-2 text-sm text-white/70">Last updated {LAST_UPDATED} · Version {TERMS_VERSION}</p>

          <div className="mt-6 inline-flex rounded-xl bg-white/10 p-1" role="tablist" aria-label="Legal documents">
            {Object.entries(DOCS).map(([key, d]) => (
              <Link key={key} to={`/${key}`} role="tab" aria-selected={doc === key}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  doc === key ? 'bg-accent text-navy' : 'text-white/80 hover:text-white'}`}>
                <d.Icon size={15} /> {d.title}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[16rem_1fr]">
        <aside>
          <details className="card p-4 lg:hidden">
            <summary className="cursor-pointer font-semibold text-navy">On this page</summary>
            <div className="mt-3"><Toc doc={doc} sections={sections} /></div>
          </details>
          <nav aria-label="Contents" className="card sticky top-24 hidden max-h-[calc(100vh-7rem)] overflow-y-auto p-4 lg:block">
            <p className="mb-2 px-3 text-xs font-bold uppercase tracking-wider text-gray-400">Contents</p>
            <Toc doc={doc} sections={sections} />
          </nav>
        </aside>

        <article className="card min-w-0 p-6 sm:p-10">
          {SHOW_DRAFT_NOTICE && (
            <div className="mb-8 flex items-start gap-3 rounded-xl border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-900">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <p>This document is a draft and has not yet been reviewed by a lawyer. It may change before NATIIR launches.</p>
            </div>
          )}

          <LegalDocument doc={doc} />

          <div className="mt-10 flex flex-wrap gap-3 border-t border-gray-100 pt-6">
            <Link to={`/${other}`} className="btn-outline">Read the {DOCS[other].title}</Link>
            <Link to="/contact" className="btn-primary"><Mail size={16} /> Contact us</Link>
          </div>
        </article>
      </div>
    </div>
  )
}