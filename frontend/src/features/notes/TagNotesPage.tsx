import { useNavigate, useParams } from 'react-router-dom'
import { FileText, Hash } from '@/design/icons'
import { EmptyState } from '@/design/components/EmptyState'
import { useNotes } from '@/features/notes/hooks'
import { QueryState } from '@/design/components/QueryState'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function TagNotesPage() {
  const { name } = useParams<{ name: string }>()
  useDocumentTitle(name ? `#${name}` : 'Tags')
  const navigate = useNavigate()
  const notes = useNotes({ tag: name })

  if (!name) return null
  if (!notes.data) return <QueryState query={notes} />

  if (notes.data.length === 0) {
    return <EmptyState title={`No notes tagged #${name}`} />
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <h1 className="h2 mb-6 flex items-center gap-2 text-text">
        <Hash size={22} strokeWidth={1.75} className="hl-coral" />
        <span>{name}</span>
      </h1>
      <ul className="flex flex-col gap-1">
        {notes.data.map((note) => (
          <li key={note.id}>
            <button
              type="button"
              onClick={() => navigate(`/notes/${note.id}`)}
              className="ui-nav-item flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-left text-sm text-text"
            >
              <FileText size={15} strokeWidth={1.5} className="shrink-0 text-muted" />
              <span className="truncate">{note.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
