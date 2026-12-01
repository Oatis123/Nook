import { type FormEvent, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { sceneUrl } from '@/assets/scenes'
import { Button } from '@/design/components/Button'
import { ThemeToggle } from '@/design/components/ThemeToggle'
import { Send } from '@/design/icons'
import { TelegramLoginPanel } from '@/features/auth/TelegramLoginPanel'
import { useCurrentUser, useLogin } from '@/features/auth/hooks'
import { ApiError } from '@/lib/api'
import { APP_NAME } from '@/lib/env'
import { safeNextPath } from '@/lib/nav'
import { useResolvedTheme } from '@/lib/theme'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function LoginPage() {
  const { data: user, isLoading: userLoading } = useCurrentUser()
  const [searchParams] = useSearchParams()
  useDocumentTitle('Sign in')
  const login = useLogin()
  const theme = useResolvedTheme()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showTelegram, setShowTelegram] = useState(false)

  if (!userLoading && user) return <Navigate to={safeNextPath(searchParams.get('next'))} replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    login.mutate({ username, password })
  }

  return (
    <div className="flex min-h-dvh flex-col bg-bg px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between pb-6">
        <span className="px text-base lowercase text-text">{APP_NAME.toLowerCase()}</span>
        <ThemeToggle />
      </div>

      <main className="mx-auto grid w-full max-w-4xl flex-1 items-center py-4">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-[1.08fr_1fr] md:items-stretch">
          <div
            className="scene relative flex min-h-52 items-end overflow-hidden p-4 sm:p-5 md:min-h-[430px]"
            style={{ backgroundImage: `url(${sceneUrl('ring', theme, 'wide-5')})` }}
          >
            <div className="glass relative z-10 max-w-sm rounded-md p-4 sm:p-5">
              <p className="px text-sm lowercase text-text">{APP_NAME.toLowerCase()}</p>
              <p className="mt-2 font-(family-name:--font-prose) text-sm leading-relaxed text-(--prose)">
                A quiet, self-hosted space for markdown notes, linked tasks, and focused days.
              </p>
            </div>
          </div>

          <div className="panel flex flex-col justify-center p-6 sm:p-8">
            <h1 className="h2 text-text">
              {showTelegram ? (
                <>
                  Log in with <span className="hl-coral">Telegram</span>
                </>
              ) : (
                <>
                  Sign <span className="hl-coral">in</span>
                </>
              )}
            </h1>
            <p className="mt-1.5 mb-6 text-sm text-muted">
              {showTelegram
                ? 'Confirm this session from your linked Telegram account.'
                : 'Enter your workspace credentials to continue.'}
            </p>

            {showTelegram ? (
              <TelegramLoginPanel onBack={() => setShowTelegram(false)} />
            ) : (
              <>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="username" className="text-xs font-medium text-muted">
                      Username
                    </label>
                    <input
                      id="username"
                      autoFocus
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="h-[38px] w-full rounded-sm border px-3 text-sm outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="password" className="text-xs font-medium text-muted">
                      Password
                    </label>
                    <input
                      id="password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-[38px] w-full rounded-sm border px-3 text-sm outline-none"
                    />
                  </div>

                  {login.isError && (
                    <p role="alert" className="text-sm text-coral">
                      {login.error instanceof ApiError
                        ? login.error.message
                        : 'Something went wrong. Please try again.'}
                    </p>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={login.isPending}
                    className="mt-1"
                  >
                    {login.isPending ? 'Signing in…' : 'Sign in'}
                  </Button>
                </form>

                <Button
                  variant="secondary"
                  onClick={() => setShowTelegram(true)}
                  className="mt-3 w-full"
                >
                  <Send size={15} strokeWidth={1.5} />
                  Log in with Telegram
                </Button>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
