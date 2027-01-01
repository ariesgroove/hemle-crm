export type ThemePreference = 'light' | 'dark'
export type DensityPreference = 'comfortable' | 'compact'

export type Preferences = {
  theme: ThemePreference
  density: DensityPreference
}

const STORAGE_KEY = 'hemle-preferences'

export const DEFAULT_PREFERENCES: Preferences = {
  theme: 'light',
  density: 'comfortable',
}

export function loadPreferences(): Preferences {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Preferences> | null
    return {
      theme: stored?.theme === 'dark' ? 'dark' : 'light',
      density: stored?.density === 'compact' ? 'compact' : 'comfortable',
    }
  } catch {
    return DEFAULT_PREFERENCES
  }
}

export function savePreferences(preferences: Preferences): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
  applyPreferences(preferences)
}

export function resetPreferences(): Preferences {
  localStorage.removeItem(STORAGE_KEY)
  applyPreferences(DEFAULT_PREFERENCES)
  return DEFAULT_PREFERENCES
}

export function applyPreferences(preferences: Preferences): void {
  document.documentElement.dataset.theme = preferences.theme
  document.documentElement.dataset.density = preferences.density
}
