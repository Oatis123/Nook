import { EmptyState } from '@/design/components/EmptyState'
import { formatDateTime } from '@/lib/format'
import {
  useEmptyTrash,
  useNotes,
  usePermanentlyDeleteNote,
  useRestoreNote,
} from '@/features/notes/hooks'
import { QueryState } from '@/design/components/QueryState'
import { confirmAction } from '@/lib/confirm'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function TrashPage() {
  useDocumentTitle('Trash')
  const trashed = useNotes({ deleted: true })
  const restore = useRestoreNote()
  const permanentlyDelete = usePermanentlyDeleteNote()
  const emptyTrash = useEmptyTrash()

  if (!trashed.data) return <QueryState query={trashed} />

  if (trashed.data.length === 0) {
    return <EmptyState title="Trash is empty" />
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="h2 text-text">
          Deleted <span className="hl-coral">notes</span>
        </h1>
        <button
          type="button"
          onClick={async () => {
            const ok = await confirmAction({
              title: 'Empty trash?',
              description: 'Every note in the trash is deleted permanently. This cannot be undone.',
              confirmLabel: 'Empty trash',
              danger: true,
            })
            if (ok) emptyTrash.mutate()
          }}
          className="btn btn-sm btn-ghost text-coral"
        >
          Empty trash
        </button>
      </div>
      <p className="mb-4 text-sm text-muted">
        Notes are removed automatically 30 days after being trashed.
      </p>

      <ul className="flex flex-col gap-2">
        {trashed.data.map((note) => (
          <li
            key={note.id}
            className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-3 text-sm"
          >
            <div className="min-w-0">
              <div className="truncate font-medium text-text">{note.title}</div>
              <div className="mt-0.5 font-mono text-xs tabular-nums text-muted">
                Trashed {note.deleted_at ? formatDateTime(note.deleted_at) : ''}
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => restore.mutate(note.id)}
                className="btn btn-sm btn-ghost"
              >
                Restore
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirmAction({
                    title: 'Delete permanently?',
                    description: `"${note.title}" will be deleted for good. This cannot be undone.`,
                    confirmLabel: 'Delete',
                    danger: true,
                  })
                  if (ok) permanentlyDelete.mutate(note.id)
                }}
                className="btn btn-sm btn-ghost text-coral"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
