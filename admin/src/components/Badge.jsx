const tones = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  yellow: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  orange: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  red: 'bg-red-50 text-red-700 ring-red-600/20',
  gray: 'bg-gray-100 text-gray-600 ring-gray-500/20',
}

const map = {
  // good
  published: 'green', verified: 'green', success: 'green', active: 'green', resolved: 'green',
  // waiting
  pending_approval: 'yellow', pending: 'yellow', new: 'yellow', expiring: 'yellow', open: 'yellow',
  // in progress
  under_review: 'blue', initiated: 'blue', read: 'blue', in_progress: 'blue',
  // needs action
  more_info_required: 'orange',
  // bad
  rejected: 'red', failed: 'red', suspended: 'red', inactive: 'red', expired: 'red', cancelled: 'red',
  // finished / neutral
  closed: 'gray',
}

export default function Badge({ value }) {
  const tone = tones[map[value]] || tones.gray
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${tone}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {String(value ?? '-').replaceAll('_', ' ')}
    </span>
  )
}