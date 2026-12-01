import { useEffect } from 'react'
import { Send } from '@/design/icons'
import { APP_NAME } from '@/lib/env'
import { Button } from '@/design/components/Button'
import { QrCode } from '@/design/components/QrCode'
import { Vivi } from '@/design/components/Vivi'
import { useCreateTelegramLinkToken, useCurrentUser, useLogout } from '@/features/auth/hooks'

/** Blocks the whole app until Telegram is connected — spec §5.1 step 4 / §5.2, and
 * applies to every account including admin. */
export function TelegramGate() {
  useCurrentUser({ poll: true })
  const createLinkToken = useCreateTelegramLinkToken()
  const logout = useLogout()

  useEffect(() => {
    createLinkToken.mutate()
    // Intentionally runs once on mount; after that a fresh link is requested when the
    // current one expires (below) or when the user asks for one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Links expire after a few minutes; replace an expired one automatically rather than
  // leaving a QR code on screen that the bot will reject.
  const expiresAt = createLinkToken.data?.expires_at
  useEffect(() => {
    if (!expiresAt) return
    const ms = new Date(expiresAt).getTime() - Date.now()
    const timer = setTimeout(() => createLinkToken.mutate(), Math.max(ms, 0) + 1000)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when a new link arrives
  }, [expiresAt])

  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg px-4 py-8">
      <div className="panel flex w-full max-w-md flex-col items-center gap-5 p-6 text-center sm:p-8">
        <Vivi state="idle" />
        <div>
          <h1 className="h2 text-text">
            Connect <span className="hl-coral">Telegram</span>
          </h1>
          <p className="mx-auto mt-2 max-w-sm font-(family-name:--font-prose) text-sm leading-relaxed text-muted">
            {APP_NAME} uses Telegram for reminders and quick task capture. Connect your account to
            continue — this is a one-time step.
          </p>
        </div>

        {createLinkToken.data && (
          <>
            <div className="rounded-md border border-border bg-raised p-3">
              <QrCode value={createLinkToken.data.deep_link_url} />
            </div>
            <a
              href={createLinkToken.data.deep_link_url}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary no-underline"
            >
              <Send size={15} strokeWidth={1.5} />
              Open in Telegram
            </a>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => createLinkToken.mutate()}
              disabled={createLinkToken.isPending}
            >
              Link not working? Get a new one
            </Button>
          </>
        )}

        {createLinkToken.isPending && !createLinkToken.data && (
          <div className="h-[200px] w-[200px] animate-pulse rounded-md border border-border bg-raised" />
        )}

        {createLinkToken.isError && (
          <div className="flex flex-col items-center gap-2">
            <p className="text-sm text-coral">Couldn&apos;t create a connection link.</p>
            <Button variant="secondary" onClick={() => createLinkToken.mutate()}>
              Try again
            </Button>
          </div>
        )}

        <Button variant="ghost" size="sm" onClick={() => logout.mutate()}>
          Log out
        </Button>
      </div>
    </div>
  )
}
