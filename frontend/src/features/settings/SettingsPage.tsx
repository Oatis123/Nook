import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { clsx } from 'clsx'
import { Download, Plus, Upload } from '@/design/icons'
import { Button } from '@/design/components/Button'
import { Dialog } from '@/design/components/Dialog'
import { Switch } from '@/design/components/Switch'
import { ThemeToggle } from '@/design/components/ThemeToggle'
import { ApiError } from '@/lib/api'
import { errorMessage } from '@/lib/errors'
import { formatDateTime } from '@/lib/format'
import {
  useApiTokens,
  useChangePassword,
  useCreateApiToken,
  useCurrentUser,
  useRevokeAllSessions,
  useRevokeApiToken,
  useRevokeSession,
  useSessions,
  useUnlinkTelegram,
  useUpdateProfile,
} from '@/features/auth/hooks'
import { useImportJob, useUploadVaultImport } from '@/features/notes/hooks'
import { vaultExportUrl } from '@/features/notes/api'
import { confirmAction } from '@/lib/confirm'
import { CopyField } from '@/design/components/CopyField'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

function timezoneOptions(): string[] {
  try {
    return Intl.supportedValuesOf('timeZone')
  } catch {
    return [Intl.DateTimeFormat().resolvedOptions().timeZone]
  }
}

function AppearanceSection() {
  return (
    <section className="border-b border-border py-8 first:pt-0">
      <h2 className="h3 mb-4 text-text">Appearance</h2>
      <div className="flex flex-col gap-5">
        <div>
          <p className="mb-2 text-xs font-medium text-muted">Theme</p>
          <ThemeToggle />
        </div>
      </div>
    </section>
  )
}

function ProfileSection() {
  const { data: user } = useCurrentUser()
  const updateProfile = useUpdateProfile()

  if (!user) return null

  return (
    <section className="border-b border-border py-8">
      <h2 className="h3 mb-4 text-text">Profile</h2>
      <div className="flex max-w-xs flex-col gap-1.5">
        <label htmlFor="timezone" className="text-xs font-medium text-muted">
          Timezone
        </label>
        <select
          id="timezone"
          value={user.timezone}
          onChange={(e) => updateProfile.mutate({ timezone: e.target.value })}
          className="h-[38px] w-full rounded-sm border px-3 text-sm outline-none"
        >
          {timezoneOptions().map((tz) => (
            <option key={tz} value={tz}>
              {tz}
            </option>
          ))}
        </select>
      </div>
    </section>
  )
}

function TelegramSection() {
  const { data: user } = useCurrentUser()
  const updateProfile = useUpdateProfile()
  const unlink = useUnlinkTelegram()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')

  if (!user) return null

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      setPassword('')
      unlink.reset()
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    unlink.mutate(password, { onSuccess: () => handleOpenChange(false) })
  }

  return (
    <section className="border-b border-border py-8">
      <h2 className="h3 mb-4 text-text">Telegram</h2>
      <div className="flex items-center justify-between gap-4">
        <span className={clsx('tag fill', user.telegram_linked ? 'c-bi' : 'text-muted')}>
          <span className="cat" />
          {user.telegram_linked ? 'Connected' : 'Not connected'}
        </span>
        <Dialog
          open={open}
          onOpenChange={handleOpenChange}
          trigger={<Button variant="secondary">Disconnect</Button>}
          title="Disconnect Telegram"
          description="You'll be asked to reconnect before you can use the app again."
        >
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
              Current password
              <input
                type="password"
                autoComplete="current-password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-[38px] w-full rounded-sm border px-3 text-sm outline-none"
              />
            </label>
            {unlink.isError && (
              <p role="alert" className="text-sm text-coral">
                {errorMessage(unlink.error)}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" disabled={unlink.isPending || !password}>
                Disconnect
              </Button>
            </div>
          </form>
        </Dialog>
      </div>
      <div className="mt-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-text">Ideas note</p>
          <p className="text-sm text-muted">
            Ideas you send the bot (the &quot;Это идея&quot; button or{' '}
            <span className="mono">/idea</span>) are added to it. Show it at the top of the notes
            list.
          </p>
        </div>
        <Switch
          checked={!user.ideas_note_hidden}
          onCheckedChange={(show) => updateProfile.mutate({ ideas_note_hidden: !show })}
          label="Show the Ideas note in the notes list"
        />
      </div>
      <div className="mt-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-text">Weekly summary</p>
          <p className="text-sm text-muted">
            Every Monday at <span className="mono">{user.daily_reminder_time.slice(0, 5)}</span>,
            the bot sends the week&apos;s tasks. <span className="mono">/week</span> shows them any
            time.
          </p>
        </div>
        <Switch
          checked={user.weekly_digest_enabled}
          onCheckedChange={(on) => updateProfile.mutate({ weekly_digest_enabled: on })}
          label="Send the weekly summary on Mondays"
        />
      </div>
    </section>
  )
}

function NewApiTokenDialog() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [createdToken, setCreatedToken] = useState<string | null>(null)
  const createToken = useCreateApiToken()

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    createToken.mutate(trimmed, { onSuccess: (token) => setCreatedToken(token.token) })
  }

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      setName('')
      setCreatedToken(null)
      createToken.reset()
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      trigger={
        <Button variant="primary">
          <Plus size={16} strokeWidth={1.5} />
          New token
        </Button>
      }
      title="New API token"
      description="Used to connect an MCP client, such as Claude, to your account."
    >
      {createdToken ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">Copy this token now — it won&apos;t be shown again.</p>
          <CopyField value={createdToken} label="API token" />
          <Button variant="secondary" onClick={() => handleOpenChange(false)}>
            Done
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="token-name" className="text-xs font-medium text-muted">
              Name
            </label>
            <input
              id="token-name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Claude Desktop"
              className="h-[38px] w-full rounded-sm border px-3 text-sm outline-none"
            />
          </div>
          <Button type="submit" variant="primary" disabled={!name.trim() || createToken.isPending}>
            {createToken.isPending ? 'Creating…' : 'Create token'}
          </Button>
        </form>
      )}
    </Dialog>
  )
}

function ApiTokensSection() {
  const tokens = useApiTokens()
  const revokeToken = useRevokeApiToken()
  const mcpUrl = `${window.location.origin}/mcp`

  return (
    <section className="border-b border-border py-8">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="h3 text-text">API tokens</h2>
        <NewApiTokenDialog />
      </div>
      <p className="mb-4 text-sm text-muted">
        Connect an MCP client (Claude Desktop, Claude Code, ...) to your notes and tasks. Point it
        at <code className="mono">{mcpUrl}</code> with one of the tokens below as a bearer token.
      </p>
      {(tokens.data?.length ?? 0) === 0 ? (
        <p className="text-sm text-muted">No tokens yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {tokens.data?.map((token) => (
            <li
              key={token.id}
              className="flex items-center justify-between gap-3 rounded-sm border border-border bg-surface px-3.5 py-2.5 text-sm"
            >
              <div>
                <div className="font-medium text-text">{token.name}</div>
                <div className="font-mono text-xs text-muted">
                  Created {formatDateTime(token.created_at)}
                  {token.last_used_at && <> · last used {formatDateTime(token.last_used_at)}</>}
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  const ok = await confirmAction({
                    title: `Revoke "${token.name}"?`,
                    description: 'Clients using this token lose access immediately.',
                    confirmLabel: 'Revoke',
                    danger: true,
                  })
                  if (ok) revokeToken.mutate(token.id)
                }}
                className="text-muted hover:text-coral"
              >
                Revoke
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function VaultSection() {
  const queryClient = useQueryClient()
  const uploadImport = useUploadVaultImport()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [jobId, setJobId] = useState<string | null>(null)
  const importJob = useImportJob(jobId)
  const status = importJob.data?.status

  useEffect(() => {
    if (status !== 'done' && status !== 'failed') return
    queryClient.invalidateQueries({ queryKey: ['notes'] })
    queryClient.invalidateQueries({ queryKey: ['folders'] })
    queryClient.invalidateQueries({ queryKey: ['tags'] })
    queryClient.invalidateQueries({ queryKey: ['attachments'] })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when the job's status itself changes, not on every queryClient identity
  }, [status])

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setJobId(null)
    uploadImport.mutate(file, { onSuccess: (job) => setJobId(job.id) })
  }

  const report = importJob.data?.report

  return (
    <section className="border-b border-border py-8">
      <h2 className="h3 mb-4 text-text">Obsidian vault</h2>
      <div className="flex max-w-sm flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">Export everything as a .zip.</p>
          {/* A button that navigates to the download (the response is an attachment, so
              the page stays) — not a button nested inside a link. */}
          <Button variant="secondary" onClick={() => window.location.assign(vaultExportUrl())}>
            <Download size={14} strokeWidth={1.5} />
            Export vault
          </Button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">Import a vault from a .zip.</p>
          <Button
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadImport.isPending || status === 'pending' || status === 'processing'}
          >
            <Upload size={14} strokeWidth={1.5} />
            {uploadImport.isPending ? 'Uploading…' : 'Import vault'}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".zip"
            className="hidden"
            aria-label="Import vault"
            onChange={handleFileChange}
          />
        </div>

        {uploadImport.isError && (
          <p role="alert" className="text-sm text-coral">
            {errorMessage(uploadImport.error)}
          </p>
        )}

        {(status === 'pending' || status === 'processing') && (
          <div role="status" className="flex flex-col gap-2">
            <div className="progress indeterminate">
              <i />
            </div>
            <p className="text-xs text-muted">
              Importing… this can take a few minutes for a large vault.
            </p>
          </div>
        )}

        {status === 'done' && report && (
          <div className="rounded-sm border border-border bg-surface px-3.5 py-2.5 text-sm">
            <p className="text-text">
              Imported <span className="mono">{report.notes_imported}</span> note
              {report.notes_imported === 1 ? '' : 's'} and{' '}
              <span className="mono">{report.attachments_imported}</span> attachment
              {report.attachments_imported === 1 ? '' : 's'}.
            </p>
            {report.conflicts.length > 0 && (
              <p className="mt-1 text-muted">
                {report.conflicts.length} title conflict(s) renamed.
              </p>
            )}
            {report.errors.length > 0 && (
              <ul className="mt-1 list-disc pl-4 text-coral">
                {report.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {status === 'failed' && (
          <div className="rounded-sm border border-coral/40 bg-(--coral-wash) px-3.5 py-2.5 text-sm text-coral">
            Import failed.
            {report?.errors.map((err, i) => (
              <div key={i}>{err}</div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function PasswordSection() {
  const changePassword = useChangePassword()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          setCurrentPassword('')
          setNewPassword('')
        },
      },
    )
  }

  return (
    <section className="border-b border-border py-8">
      <h2 className="h3 mb-4 text-text">Password</h2>
      <form onSubmit={handleSubmit} className="flex max-w-xs flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="current-password" className="text-xs font-medium text-muted">
            Current password
          </label>
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="h-[38px] w-full rounded-sm border px-3 text-sm outline-none"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="new-password" className="text-xs font-medium text-muted">
            New password
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="h-[38px] w-full rounded-sm border px-3 text-sm outline-none"
          />
        </div>

        {changePassword.isError && (
          <p role="alert" className="text-sm text-coral">
            {changePassword.error instanceof ApiError
              ? changePassword.error.message
              : 'Something went wrong.'}
          </p>
        )}
        {changePassword.isSuccess && <p className="text-sm text-glacier">Password updated.</p>}

        <Button type="submit" variant="secondary" disabled={changePassword.isPending}>
          {changePassword.isPending ? 'Updating…' : 'Update password'}
        </Button>
      </form>
    </section>
  )
}

function SessionsSection() {
  const sessions = useSessions()
  const revokeSession = useRevokeSession()
  const revokeAll = useRevokeAllSessions()

  return (
    <section className="py-8">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="h3 text-text">Active sessions</h2>
        {(sessions.data?.length ?? 0) > 1 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              const ok = await confirmAction({
                title: 'Log out everywhere?',
                description:
                  'Every browser and device signed in to your account, including this one, is signed out.',
                confirmLabel: 'Log out everywhere',
                danger: true,
              })
              if (ok) revokeAll.mutate()
            }}
            className="text-coral hover:text-coral"
          >
            Log out everywhere
          </Button>
        )}
      </div>
      <ul className="flex flex-col gap-2">
        {sessions.data?.map((session) => (
          <li
            key={session.id}
            className="flex items-center justify-between gap-3 rounded-sm border border-border bg-surface px-3.5 py-2.5 text-sm"
          >
            <div>
              <div className="text-text">
                {session.user_agent || 'Unknown device'}
                {session.is_current && (
                  <span className="tag fill c-bi ml-2">
                    <span className="cat" />
                    this device
                  </span>
                )}
              </div>
              <div className="font-mono text-xs text-muted">
                {session.ip} · since {formatDateTime(session.created_at)}
              </div>
            </div>
            {!session.is_current && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => revokeSession.mutate(session.id)}
                className="text-muted hover:text-coral"
              >
                Revoke
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function SettingsPage() {
  useDocumentTitle('Settings')
  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <h1 className="h2 mb-2 text-text">
        Workspace <span className="hl-coral">settings</span>
      </h1>
      <AppearanceSection />
      <ProfileSection />
      <TelegramSection />
      <ApiTokensSection />
      <VaultSection />
      <PasswordSection />
      <SessionsSection />
    </div>
  )
}
