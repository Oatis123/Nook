import { Monitor, Moon, Sun } from '@/design/icons'
import { type ThemePreference, transitionOriginFromEvent, useThemeStore } from '@/lib/theme'

const OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'carbon', label: 'Carbon', icon: Moon },
  { value: 'field', label: 'Field', icon: Sun },
  { value: 'system', label: 'System', icon: Monitor },
]

export function ThemeToggle() {
  const preference = useThemeStore((s) => s.preference)
  const setPreference = useThemeStore((s) => s.setPreference)

  return (
    <div role="radiogroup" aria-label="Theme" className="ui-fluid-segments [--segment-count:3]">
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={preference === value}
          aria-label={label}
          title={label}
          onClick={(e) => setPreference(value, transitionOriginFromEvent(e))}
          className="inline-flex h-9 w-9 items-center justify-center"
        >
          <Icon size={16} strokeWidth={1.5} />
        </button>
      ))}
    </div>
  )
}
