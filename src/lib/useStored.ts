import { useEffect, useState } from 'react'

/** useState that survives a reload. Falls back to memory if storage is unavailable. */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(`ct:${key}`)
      return raw === null ? initial : (JSON.parse(raw) as T)
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(`ct:${key}`, JSON.stringify(value))
    } catch {
      // Private mode or blocked storage: keep working for this visit.
    }
  }, [key, value])
  return [value, setValue] as const
}
