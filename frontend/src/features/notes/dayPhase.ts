import { useEffect, useState } from 'react'
import { SCENES, type SceneKind } from '@/assets/scenes'
import { type ResolvedTheme } from '@/lib/theme'

/** The four parts of the day that change the note page's side scenery. The boundaries
 * are hours a person would name the phase by: night ends at 5, evening at 22. */
export type DayPhase = 'morning' | 'day' | 'evening' | 'night'

export function dayPhaseAt(date: Date): DayPhase {
  const hour = date.getHours()
  if (hour < 5 || hour >= 22) return 'night'
  if (hour < 11) return 'morning'
  if (hour < 17) return 'day'
  return 'evening'
}

/** Portrait, landscape and ultrawide compositions for the note gutters and Today header. */
export interface NoteScene {
  tall: string
  wide: string
  ultrawide: string
}

const PHASE_SCENE: Record<DayPhase, SceneKind> = {
  morning: 'spires',
  day: 'ring',
  evening: 'city',
  night: 'beacon',
}

export function sceneFor(phase: DayPhase, theme: ResolvedTheme): NoteScene {
  const set = SCENES[PHASE_SCENE[phase]][theme]
  return {
    tall: set.tall,
    wide: set.wide,
    ultrawide: set['wide-5'],
  }
}

/** Re-reads the clock every minute (a phase boundary crossed while the tab is open
 * should not wait for a reload) and again whenever the tab becomes visible, since
 * background tabs throttle timers. */
export function useDayPhase(): DayPhase {
  const [phase, setPhase] = useState(() => dayPhaseAt(new Date()))

  useEffect(() => {
    const update = () => setPhase(dayPhaseAt(new Date()))
    const timer = window.setInterval(update, 60_000)
    document.addEventListener('visibilitychange', update)
    window.addEventListener('focus', update)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
      window.removeEventListener('focus', update)
    }
  }, [])

  return phase
}
