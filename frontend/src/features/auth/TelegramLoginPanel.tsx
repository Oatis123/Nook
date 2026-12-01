import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from '@/design/icons'
import { Button } from '@/design/components/Button'
import { QrCode } from '@/design/components/QrCode'
import { errorMessage } from '@/lib/errors'
import {
  meQueryKey,
  useCreateTelegramLoginToken,
  useTelegramLoginStatus,
} from '@/features/auth/hooks'

export function TelegramLoginPanel({ onBack }: { onBack: () => void }) {
  const queryClient = useQueryClient()
  const createToken = useCreateTelegramLoginToken()
  const [plainToken, setPlainToken] = useState<string | null>(null)
  const status = useTelegramLoginStatus(plainToken)

  function requestNewToken() {
    createToken.mutate(undefined, {
      onSuccess: (data) => {
        const token = data.deep_link_url.split('login_').pop() ?? null
        setPlainToken(token)
      },
    })
  }

  useEffect(() => {
    requestNewToken()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (status.data?.status === 'confirmed' && status.data.user) {
      queryClient.setQueryData(meQueryKey, status.data.user)
    }
  }, [status.data, queryClient])

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <Button variant="ghost" size="sm" onClick={onBack} className="self-start">
        <ArrowLeft size={14} strokeWidth={1.5} />
        Back to password
      </Button>

      <p className="text-sm text-muted">Scan with Telegram, or open the link on this device.</p>

      {createToken.data && (
        <>
          <div className="rounded-md border border-border bg-raised p-2.5">
            <QrCode value={createToken.data.deep_link_url} />
          </div>
          <a
            href={createToken.data.deep_link_url}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary no-underline"
          >
            Open in Telegram
          </a>
          {createToken.data.confirm_code && (
            <div className="flex flex-col items-center gap-1.5">
              <p className="text-xs text-muted">In Telegram, tap this code to confirm:</p>
              <p
                className="rounded-sm border border-border bg-raised px-4 py-1.5 font-mono text-2xl tracking-widest text-text"
                aria-label={`Confirmation code ${createToken.data.confirm_code}`}
              >
                {createToken.data.confirm_code}
              </p>
            </div>
          )}
        </>
      )}

      {createToken.isPending && (
        <div className="h-[200px] w-[200px] animate-pulse rounded-md border border-border bg-raised" />
      )}

      {createToken.isError && (
        <div role="alert" className="flex flex-col items-center gap-2">
          <p className="text-sm text-coral">{errorMessage(createToken.error)}</p>
          <Button variant="secondary" onClick={requestNewToken}>
            Try again
          </Button>
        </div>
      )}

      {status.data?.status === 'denied' && (
        <p className="text-sm text-coral">Login was denied. Try again.</p>
      )}
      {status.data?.status === 'expired' && (
        <p className="text-sm text-coral">This link expired.</p>
      )}
      {(status.data?.status === 'denied' || status.data?.status === 'expired') && (
        <Button variant="secondary" onClick={requestNewToken}>
          Get a new link
        </Button>
      )}
    </div>
  )
}
