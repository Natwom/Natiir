import { useCallback, useSyncExternalStore } from 'react'

const KEY = 'natiir_saved'
const listeners = new Set()

const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(v) ? v.filter(Number.isInteger) : []
  } catch {
    return []
  }
}

let cache = read()

function write(ids) {
  cache = ids
  try { localStorage.setItem(KEY, JSON.stringify(ids)) } catch { /* storage unavailable */ }
  listeners.forEach((l) => l())
}

function subscribe(cb) {
  listeners.add(cb)
  const onStorage = (e) => { if (e.key === KEY) { cache = read(); cb() } }
  window.addEventListener('storage', onStorage)
  return () => { listeners.delete(cb); window.removeEventListener('storage', onStorage) }
}

export function useSaved() {
  const ids = useSyncExternalStore(subscribe, () => cache)
  const toggle = useCallback(
    (id) => write(cache.includes(id) ? cache.filter((x) => x !== id) : [...cache, id]),
    [],
  )
  const isSaved = useCallback((id) => ids.includes(id), [ids])
  const setAll = useCallback((next) => write([...new Set(next)]), [])
  const addMany = useCallback((more) => write([...new Set([...cache, ...more])]), [])
  const clear = useCallback(() => write([]), [])
  return { ids, isSaved, toggle, setAll, addMany, clear }
}