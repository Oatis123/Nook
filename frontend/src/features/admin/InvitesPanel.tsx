import { type FormEvent, useState } from 'react'
import { Plus } from '@/design/icons'
import { clsx } from 'clsx'
import { Button } from '@/design/components/Button'
import { Dialog } from '@/design/components/Dialog'
import { EmptyState } from '@/design/components/EmptyState'
import type { Invite, InviteStatus } from '@/lib/types'
import { formatDate } from '@/lib/format'
import { useCreateInvite, useInvites, useRevokeInvite } from '@/features/admin/hooks'
import { confirmAction } from '@/lib/confirm'
import { CopyField } from '@/design/components/CopyField'

const STATUS_STYLES: Record<InviteStatus, string> = {
  active: 'tag fill c-bi',
  used: 'tag fill text-muted',
  expired: 'tag fill text-muted',
  revoked: 'tag fill c-prop',
}

function NewInviteDialog() {
  const [open, setOpen] = useState(false)
  const [comment, setComment] = useState('')
  const [expiresInDays, setExpiresInDays] = useState('7')
  const [createdUrl, setCreatedUrl] = useState<string | null>(null)
  const createInvite = useCreateInvite()

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    createInvite.mutate(
      {
        comment: comment.trim() || null,
        expires_in_days: expiresInDays ? Number(expiresInDays) : null,
      },
      { onSuccess: (invite) => setCreatedUrl(invite.invite_url) },
    )
  }

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      setComment('')
      setExpiresInDays('7')
      setCreatedUrl(null)
      createInvite.reset()
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      trigger={
        <Button variant="primary">
          <Plus size={16} strokeWidth={1.5} />
          New invite
        </Button>
      }
      title="New invite"
      description="One-time link, valid until used or expired."
    >
      {createdUrl ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-text-muted">
            Share this link with the person you're inviting. It's shown only once.
          </p>
          <CopyField value={createdUrl} label="Invite link" />
          <Button variant="secondary" onClick={() => handleOpenChange(false)}>
            Done
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="comment" className="text-xs font-medium text-muted">
              Comment (optional)
            </label>
            <input
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="h-[38px] w-full rounded-sm border px-3 text-sm outline-none"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="expires" className="text-xs font-medium text-muted">
              Expires in (days)
            </label>
            <input
              id="expires"
              type="number"
              min={1}
              max={365}
              value={expiresInDays}
              onChange={(e) => setExpiresInDays(e.target.value)}
              className="h-[38px] w-28 rounded-sm border px-3 font-mono text-sm outline-none"
            />
          </div>
          <Button type="submit" variant="primary" disabled={createInvite.isPending}>
            {createInvite.isPending ? 'Creating…' : 'Create invite'}
          </Button>
        </form>
      )}
    </Dialog>
  )
}

export function InvitesPanel() {
  const invites = useInvites()
  const revokeInvite = useRevokeInvite()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <NewInviteDialog />
      </div>

      {invites.data?.length === 0 && (
        <EmptyState title="No invites yet. Create one to add a person." />
      )}

      {invites.data && invites.data.length > 0 && (
        <div className="panel overflow-x-auto p-0">
          <table className="tbl min-w-[520px]">
            <thead>
              <tr>
                <th>Comment</th>
                <th>Status</th>
                <th>Used by</th>
                <th>Expires</th>
                <th className="r" />
              </tr>
            </thead>
            <tbody>
              {invites.data.map((invite: Invite) => (
                <tr key={invite.id}>
                  <td>{invite.comment || '—'}</td>
                  <td>
                    <span className={clsx('capitalize', STATUS_STYLES[invite.status])}>
                      <span className="cat" />
                      {invite.status}
                    </span>
                  </td>
                  <td className="text-muted">{invite.used_by_username || '—'}</td>
                  <td className="font-mono text-xs text-muted">
                    {formatDate(invite.expires_at)}
                  </td>
                  <td className="r">
                    {invite.status === 'active' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: 'Revoke invite?',
                            description: 'The link stops working immediately.',
                            confirmLabel: 'Revoke',
                            danger: true,
                          })
                          if (ok) revokeInvite.mutate(invite.id)
                        }}
                        className="text-muted hover:text-coral"
                      >
                        Revoke
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
