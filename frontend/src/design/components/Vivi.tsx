import { useEffect, useRef } from 'react'
import { clsx } from 'clsx'
import '@/design/oatis/vivi-cloud.js'
import type { ViviState } from '@/design/oatis/vivi-cloud'
import { useResolvedTheme } from '@/lib/theme'

/** Vivi, the oatis-style v3 mascot: a cloud of glacier pixel static (with coral sparks
 * only when annoyed) housed inside a recessed `.oled` viewfinder well. */
export function Vivi({
  state,
  size = 48,
  scale = 2,
  framed = true,
  className,
}: {
  state: ViviState
  size?: number
  scale?: number
  framed?: boolean
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const theme = useResolvedTheme()

  useEffect(() => {
    const canvas = ref.current
    const api = window.ViviCloud
    // No 2D canvas (jsdom in tests): nothing to draw, and nothing that should fail.
    if (!canvas || !api || !canvas.getContext('2d')) return
    const vivi = api.create(canvas, { size, state, theme, transparent: true })
    return () => vivi.destroy()
  }, [state, size, theme])

  const canvas = (
    <canvas
      ref={ref}
      aria-hidden
      className={clsx('pixel', !framed && className)}
      style={{ width: size * scale, height: size * scale, imageRendering: 'pixelated' }}
    />
  )

  if (!framed) return canvas

  return (
    <div className={clsx('oled inline-flex items-center justify-center p-2.5', className)}>
      {canvas}
    </div>
  )
}
