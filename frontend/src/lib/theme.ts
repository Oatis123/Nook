import { type MouseEvent, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { create } from 'zustand'

export type ThemePreference = 'carbon' | 'field' | 'system'
/** The theme actually in effect; `system` resolves to `carbon` or `field`. */
export type ResolvedTheme = 'carbon' | 'field'

const MODE_STORAGE_KEY = 'nook-theme'

/** Nook uses the oatis-style v3 ("Carbon & Field") skin (design/skins/oatis.css).
 * Its styles hang off `data-theme-skin="oatis"` on <html>, set here and before
 * first paint by public/theme-init.js. */
const SKIN = 'oatis'

/** Maps current and legacy theme strings (`light`, `dark`, `cyber`) to v3 preferences. */
export function normalizeThemePreference(raw: string | null | undefined): ThemePreference {
  if (raw === 'field' || raw === 'light') return 'field'
  if (raw === 'carbon' || raw === 'dark' || raw === 'cyber') return 'carbon'
  if (raw === 'system') return 'system'
  return 'carbon'
}

function readStoredPreference(): ThemePreference {
  try {
    return normalizeThemePreference(localStorage.getItem(MODE_STORAGE_KEY))
  } catch {
    /* localStorage unavailable — fall back to Carbon */
  }
  return 'carbon'
}

function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference !== 'system') return preference
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'field' : 'carbon'
}

function applyPreferenceToDocument(pref: ThemePreference) {
  const root = document.documentElement
  const resolved = resolveTheme(pref)
  root.setAttribute('data-theme', resolved)
  const meta = document.querySelector('meta[name="color-scheme"]')
  if (meta) {
    meta.setAttribute('content', resolved === 'field' ? 'light' : 'dark')
  }
}

/** Viewport point the theme-change reveal grows from (usually the clicked control). */
export interface ThemeTransitionOrigin {
  x: number
  y: number
}

/** Click position for pointer clicks; the control's center for keyboard activation
 * (which reports detail 0 and a 0,0 pointer position). */
export function transitionOriginFromEvent(e: MouseEvent<HTMLElement>): ThemeTransitionOrigin {
  if (e.detail > 0) return { x: e.clientX, y: e.clientY }
  const rect = e.currentTarget.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

/** Applies a theme change behind a circular reveal that grows from `origin`, using the
 * View Transitions API. Falls back to an instant switch where unsupported (and under
 * prefers-reduced-motion), which also keeps the store synchronous in tests. */
function runThemeTransition(update: () => void, origin: ThemeTransitionOrigin | undefined) {
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (typeof document.startViewTransition !== 'function' || reducedMotion) {
    update()
    return
  }

  const root = document.documentElement
  const { x, y } = origin ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 }
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))

  root.style.setProperty('--theme-transition-x', `${x}px`)
  root.style.setProperty('--theme-transition-y', `${y}px`)
  root.classList.add('theme-transition')
  // flushSync so React commits (icons, active states) before the new snapshot is taken.
  const transition = document.startViewTransition(() => flushSync(update))
  transition.ready
    .then(() => {
      // --theme-reveal is the radius of the clip circle (index.css).
      root.animate(
        { '--theme-reveal': ['0px', `${radius}px`] },
        {
          duration: 280,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          // Hold the end state — snapping back to 0px would flash the old theme for a
          // frame before the transition tears down.
          fill: 'forwards',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
    .catch(() => {
      /* transition skipped (e.g. superseded by a newer switch) — the update still applied */
    })
  void transition.finished.finally(() => root.classList.remove('theme-transition'))
}

interface ThemeState {
  preference: ThemePreference
  setPreference: (pref: ThemePreference, origin?: ThemeTransitionOrigin) => void
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  preference: readStoredPreference(),
  setPreference: (pref, origin) => {
    try {
      localStorage.setItem(MODE_STORAGE_KEY, pref)
    } catch {
      /* localStorage unavailable — preference still applies for this session */
    }
    if (pref === get().preference) {
      applyPreferenceToDocument(pref)
      return
    }
    runThemeTransition(() => {
      applyPreferenceToDocument(pref)
      set({ preference: pref })
    }, origin)
  },
}))

// Ensure DOM matches store state on module init (covers the case where the inline
// bootstrap script in index.html and this store could otherwise disagree).
applyPreferenceToDocument(useThemeStore.getState().preference)
document.documentElement.setAttribute('data-theme-skin', SKIN)

// Keep `system` preference synchronized with OS color-scheme changes and cross-tab updates.
if (typeof window !== 'undefined') {
  const media = window.matchMedia?.('(prefers-color-scheme: light)')
  media?.addEventListener('change', () => {
    if (useThemeStore.getState().preference === 'system') {
      applyPreferenceToDocument('system')
    }
  })
  window.addEventListener('storage', (event) => {
    if (event.key === MODE_STORAGE_KEY) {
      const next = normalizeThemePreference(event.newValue)
      applyPreferenceToDocument(next)
      useThemeStore.setState({ preference: next })
    }
  })
}

/** The theme actually in effect right now ('carbon' | 'field') — for code that needs a
 * concrete theme choice (canvas scenes, Vivi, syntax highlighting) rather than CSS vars. */
export function useResolvedTheme(): ResolvedTheme {
  const preference = useThemeStore((s) => s.preference)
  const media = window.matchMedia?.('(prefers-color-scheme: light)')
  return useSyncExternalStore(
    (onChange) => {
      media?.addEventListener('change', onChange)
      return () => media?.removeEventListener('change', onChange)
    },
    () => resolveTheme(preference),
  )
}
