import type { ReactNode } from 'react'
import { Vivi } from '@/design/components/Vivi'

/** oatis-style v3 empty state: Vivi inside a recessed `.oled` frame (`sleep` when empty,
 * `glitch` when something is broken), one human sentence in Literata (`.prose`), and at most one action. */
export function EmptyState({
  title,
  action,
  mood = 'sleep',
}: {
  title: string
  action?: ReactNode
  mood?: 'sleep' | 'glitch'
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
      <Vivi state={mood} />
      <p className="prose max-w-[40ch] text-[0.95rem] leading-relaxed text-muted">{title}</p>
      {action}
    </div>
  )
}
