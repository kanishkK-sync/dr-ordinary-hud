export type Preferences = {
  light: boolean
  mirror: boolean
  sparks: boolean
  motion: boolean
  size: number
}
export const storageKey = 'ordinary-hud.preferences.v1'

export function readPreferences(value: string | null, reduceMotion: boolean): Preferences {
  const defaults = { light: false, mirror: true, sparks: true, motion: !reduceMotion, size: 100 }
  try {
    const data = JSON.parse(value ?? '{}')
    for (const key of ['light', 'mirror', 'sparks', 'motion'] as const) {
      if (typeof data?.[key] === 'boolean') defaults[key] = data[key]
    }
    if (Number.isInteger(data?.size) && data.size >= 70 && data.size <= 120) defaults.size = data.size
  } catch { /* Ignore old or damaged settings. */ }
  return defaults
}

export function loadPreferences() {
  let value = null
  try { value = localStorage.getItem(storageKey) } catch { /* Private browsing */ }
  return readPreferences(value, matchMedia('(prefers-reduced-motion: reduce)').matches)
}
