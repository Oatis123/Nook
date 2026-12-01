import { isRouteErrorResponse, useRouteError } from 'react-router-dom'
import { AlertTriangle } from '@/design/icons'
import { Button } from '@/design/components/Button'
import { errorMessage, isConnectionError, isStaleChunkError } from '@/lib/errors'

/** Router-level error boundary: replaces React Router's developer error page ("Hey
 * developer 👋", stack trace) with something a user can act on. */
export function RouteError() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404

  let message = 'Something went wrong while showing this page.'
  if (notFound) message = "This page doesn't exist."
  else if (isStaleChunkError(error))
    message = 'A new version of the app is available. Reload to continue.'
  else if (isConnectionError(error)) message = errorMessage(error)

  const heading = notFound ? (
    <>
      Page <span className="hl-coral">not</span> found
    </>
  ) : (
    <>
      Something went <span className="hl-coral">wrong</span>
    </>
  )

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-bg px-6 text-center">
      <AlertTriangle size={28} strokeWidth={1.5} className="text-coral" />
      <div className="flex flex-col items-center gap-2">
        <h1 className="h2 text-text">{heading}</h1>
        <p className="prose max-w-sm text-sm text-muted">{message}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {!notFound && (
          <Button variant="primary" onClick={() => window.location.reload()}>
            Try again
          </Button>
        )}
        <Button
          variant={notFound ? 'primary' : 'secondary'}
          onClick={() => window.location.assign('/')}
        >
          Go to start
        </Button>
      </div>
      {import.meta.env.DEV && error instanceof Error && (
        <pre className="oled max-w-2xl overflow-auto p-4 text-left font-mono text-xs text-(--oled-muted)">
          {error.stack}
        </pre>
      )}
    </div>
  )
}
