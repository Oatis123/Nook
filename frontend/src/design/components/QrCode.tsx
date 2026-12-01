import { useEffect, useState } from 'react'
import { useResolvedTheme } from '@/lib/theme'

/** The QR keeps a crisp high-contrast plate so it stays scannable; ink follows Carbon & Field. */
const QR_COLORS = {
  carbon: { dark: '#0B0B0C', light: '#F2F2F4' },
  field: { dark: '#122328', light: '#F7FCFC' },
} as const

export function QrCode({ value, size = 200 }: { value: string; size?: number }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)
  const theme = useResolvedTheme()

  useEffect(() => {
    let cancelled = false
    // Loaded on demand: only the Telegram linking and login screens draw a QR code.
    import('qrcode')
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(value, {
          width: size,
          margin: 1,
          color: QR_COLORS[theme],
        }),
      )
      .then((url) => {
        if (!cancelled) setDataUrl(url)
      })
      .catch(() => {
        if (!cancelled) setDataUrl(null)
      })
    return () => {
      cancelled = true
    }
  }, [value, size, theme])

  if (!dataUrl) {
    return (
      <div
        className="animate-pulse rounded-sm bg-raised"
        style={{ width: size, height: size }}
        aria-hidden="true"
      />
    )
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt="QR code"
      className="rounded-sm border border-line"
    />
  )
}
