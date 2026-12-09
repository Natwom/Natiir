import { initials } from '../utils'

const palette = ['bg-navy', 'bg-emerald-600', 'bg-blue-600', 'bg-purple-600', 'bg-orange-500', 'bg-rose-600', 'bg-teal-600']

export default function Avatar({ name = '', size = 36 }) {
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0)
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${palette[hash % palette.length]}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden="true"
    >
      {initials(name)}
    </div>
  )
}