import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

/**
 * Shared layout for legal pages (Terms, Privacy).
 * sections: [{ id, title, content: [string | { list: string[] }] }]
 */
export default function LegalLayout({ title, updated, intro, sections, other }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link to="/" className="text-lg font-bold text-navy">NATIIR</Link>
          <Link to="/register" className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-accent-dark">
            <ArrowLeft size={16} /> Back to sign up
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-3xl font-bold text-navy sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-gray-500">Last updated: {updated}</p>
        {intro && <p className="mt-6 max-w-3xl text-gray-700">{intro}</p>}

        <div className="mt-10 grid gap-10 lg:grid-cols-[220px_1fr]">
          <nav aria-label="Table of contents" className="hidden lg:block">
            <ul className="sticky top-6 space-y-2 text-sm">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-gray-600 hover:text-navy">
                    {i + 1}. {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <article className="space-y-8 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-6">
                <h2 className="text-xl font-semibold text-navy">{i + 1}. {s.title}</h2>
                <div className="mt-3 space-y-3 text-gray-700 leading-relaxed">
                  {s.content.map((block, j) =>
                    typeof block === 'string' ? (
                      <p key={j}>{block}</p>
                    ) : (
                      <ul key={j} className="list-disc space-y-1.5 pl-6">
                        {block.list.map((item, k) => <li key={k}>{item}</li>)}
                      </ul>
                    )
                  )}
                </div>
              </section>
            ))}
          </article>
        </div>

        <p className="mt-8 text-sm text-gray-500">
          Also read our <Link to={other.to} className="font-semibold text-navy underline">{other.label}</Link>.
        </p>
      </main>
    </div>
  )
}