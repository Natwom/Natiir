import { Link } from 'react-router-dom'

export default function AuthLayout({ aside, title, subtitle, children, footer }) {
  const { heading, text, points = [] } = aside
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:py-14">
      <div className="grid overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-black/5 md:grid-cols-5">
        <aside className="hero-bg hidden flex-col justify-between p-8 text-white md:col-span-2 md:flex lg:p-10">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 text-xl font-extrabold text-accent">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-base text-navy">N</span>
              NATIIR
            </Link>
            <h2 className="mt-10 text-3xl font-extrabold leading-tight">{heading}</h2>
            <p className="mt-3 text-white/70">{text}</p>
          </div>
          <ul className="mt-10 space-y-4">
            {points.map(([Icon, label]) => (
              <li key={label} className="flex items-start gap-3 text-sm text-white/85">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-accent">
                  <Icon size={18} />
                </span>
                <span className="pt-1.5">{label}</span>
              </li>
            ))}
          </ul>
        </aside>

        <section className="p-6 sm:p-10 md:col-span-3">
          <Link to="/" className="mb-6 inline-flex items-center gap-2 text-lg font-extrabold text-navy md:hidden">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-sm text-navy">N</span>
            NATIIR
          </Link>
          <h1 className="text-2xl font-extrabold text-navy sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-gray-500">{subtitle}</p>}
          <div className="mt-6">{children}</div>
          {footer && (
            <div className="mt-6 border-t border-gray-100 pt-5 text-center text-sm text-gray-500">{footer}</div>
          )}
        </section>
      </div>
    </div>
  )
}