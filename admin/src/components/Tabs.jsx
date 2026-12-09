export default function Tabs({ items, value, onChange }) {
  return (
    <div className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
      {items.map((t) => {
        const active = t.value === value
        return (
          <button
            key={t.value}
            onClick={() => onChange(t.value)}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm transition ${
              active ? 'bg-white font-semibold text-navy shadow-sm' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={`rounded-full px-1.5 text-[11px] font-bold ${active ? 'bg-accent/25 text-navy' : 'bg-gray-200 text-gray-500'}`}>
                {t.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}