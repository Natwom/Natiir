export function errorText(e, fallback = 'Something went wrong') {
  if (!e?.response) return 'Cannot reach the server. Is the backend running?'
  const d = e.response.data?.detail
  if (Array.isArray(d)) return d.map((x) => `${(x.loc || []).slice(1).join('.')}: ${x.msg}`).join('; ')
  return typeof d === 'string' ? d : `${fallback} (${e.response.status})`
}
