import { useQueryClient } from '@tanstack/react-query'
import {
  createContext,
  type DragEvent,
  type FormEvent,
  memo,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { clsx } from 'clsx'
import {
  Calendar,
  ChevronRight,
  File,
  Folder as FolderIcon,
  FolderPlus,
  FilePlus,
  Lightbulb,
  MoreHorizontal,
  Pencil,
  Trash2,
} from '@/design/icons'
import { Button } from '@/design/components/Button'
import { Dialog } from '@/design/components/Dialog'
import { DropdownMenu, type DropdownMenuItem } from '@/design/components/DropdownMenu'
import { IconButton } from '@/design/components/IconButton'
import { RowContextMenu } from '@/design/components/RowContextMenu'
import { useCurrentUser, useUpdateProfile } from '@/features/auth/hooks'
import { updateNote as updateNoteApi } from '@/features/notes/api'
import type { Folder, NoteSummary } from '@/lib/types'
import {
  buildTree,
  collectDescendantFolderIds,
  uniqueNoteTitle,
  type FolderNode,
} from '@/features/notes/tree'
import {
  useCreateFolder,
  useCreateNote,
  useDeleteFolder,
  useDeleteNote,
  notesKey,
  useFolders,
  useNotes,
  useOpenDailyNote,
  usePrefetchNote,
  useUpdateFolder,
  useUpdateNote,
} from '@/features/notes/hooks'
import { QueryState } from '@/design/components/QueryState'
import { useUploadAttachment } from '@/features/attachments/hooks'
import { errorMessage } from '@/lib/errors'
import { toast } from '@/lib/toast'
import { confirmAction } from '@/lib/confirm'
import { isClickDrag } from '@/lib/dragClick'

type DragPayload = { type: 'note' | 'folder'; id: string }

function isFileDrag(e: DragEvent): boolean {
  return (
    Array.from(e.dataTransfer?.types ?? []).includes('Files') ||
    (e.dataTransfer?.files?.length ?? 0) > 0
  )
}

/** Rows ask the tree to open the "Move to…" dialog — the touch- and keyboard-friendly
 * alternative to drag and drop (which phones don't support). */
const MoveContext = createContext<(payload: DragPayload) => void>(() => {})
const DRAG_MIME = 'application/x-nook-item'

export function FolderTree() {
  const foldersQuery = useFolders()
  const notesQuery = useNotes()

  if (!foldersQuery.data) return <QueryState query={foldersQuery} compact />
  if (!notesQuery.data) return <QueryState query={notesQuery} compact />
  return <LoadedFolderTree folders={foldersQuery.data} notes={notesQuery.data} />
}

/** The rows are memoized and get only stable callbacks: an autosave refetches the note
 * list and switching notes changes the active one, and with a few hundred rows (each with
 * its own menu) re-rendering them all made both visibly slow. Unchanged notes keep their
 * object identity across refetches, so their rows are skipped. */
function LoadedFolderTree({ folders, notes }: { folders: Folder[]; notes: NoteSummary[] }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { noteId: activeNoteId } = useParams<{ noteId: string }>()
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const [renaming, setRenaming] = useState<string | null>(null)
  const [moving, setMoving] = useState<DragPayload | null>(null)

  const createFolder = useCreateFolder()
  const createNote = useCreateNote()
  const updateFolder = useUpdateFolder()
  const { mutate: deleteNote } = useDeleteNote()
  const { mutateAsync: uploadAttachment } = useUploadAttachment()
  const { data: user } = useCurrentUser()
  const updateProfile = useUpdateProfile()
  const [rootDragOver, setRootDragOver] = useState(false)

  // The Ideas note (quick ideas from the Telegram bot) is pinned above the tree, wherever
  // its folder, unless hidden in Settings.
  const ideasNote = user?.ideas_note_hidden ? undefined : notes.find((n) => n.is_ideas)
  const tree = useMemo(
    () =>
      buildTree(
        folders,
        notes.filter((n) => !n.is_ideas),
      ),
    [folders, notes],
  )

  // Opening a note inside a collapsed folder (the daily note, a link, search) expands the
  // folders down to it, so the open note is always visible in the tree. Adjusted during
  // render, once per note, so collapsing the folder afterwards still works.
  const activeFolderId = notes.find((n) => n.id === activeNoteId)?.folder_id ?? null
  const revealKey = `${activeNoteId}:${activeFolderId}`
  const [revealed, setRevealed] = useState<string | null>(null)
  if (activeFolderId && revealed !== revealKey) {
    setRevealed(revealKey)
    const parentOf = new Map(folders.map((f) => [f.id, f.parent_id]))
    const chain: string[] = []
    for (
      let id: string | null = activeFolderId;
      id && !chain.includes(id);
      id = parentOf.get(id) ?? null
    ) {
      chain.push(id)
    }
    if (chain.some((id) => !expanded.has(id))) setExpanded(new Set([...expanded, ...chain]))
  }

  const toggle = useCallback((id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])
  // Rows don't call useNavigate themselves: it reads the route context, which changes on
  // every navigation and would re-render every (memoized) row each time a note is opened.
  const openNote = useCallback((id: string) => navigate(`/notes/${id}`), [navigate])
  const startRenameNote = useCallback((id: string) => setRenaming(`note:${id}`), [])
  const finishRename = useCallback(() => setRenaming(null), [])

  async function moveNoteToFolder(note: NoteSummary, folderId: string | null) {
    if (note.folder_id === folderId) return
    try {
      await updateNoteApi(note.id, {
        version: note.version,
        folder_id: folderId,
        move_to_root: folderId === null,
      })
    } catch (error) {
      toast.error(errorMessage(error))
    }
    // The ['notes'] prefix also covers the moved note's own detail query, so an open
    // editor picks up the bumped version instead of hitting a false conflict on its
    // next save.
    queryClient.invalidateQueries({ queryKey: ['notes'] })
  }

  function moveToFolder(payload: DragPayload, folderId: string | null) {
    if (payload.type === 'note') {
      const note = notes.find((n) => n.id === payload.id)
      if (note) moveNoteToFolder(note, folderId)
    } else {
      if (payload.id === folderId) return
      const node = findFolderNode(tree.roots, payload.id)
      if (node && folderId && collectDescendantFolderIds(node).has(folderId)) return
      updateFolder.mutate({
        id: payload.id,
        parent_id: folderId,
        move_to_root: folderId === null,
      })
    }
  }

  async function uploadDroppedFiles(files: File[], folderId: string | null) {
    const folderName = folderId
      ? (folders.find((f) => f.id === folderId)?.name ?? 'folder')
      : 'Root'
    try {
      await Promise.all(files.map((file) => uploadAttachment({ file, folderId })))
      toast.success(
        files.length === 1
          ? `Uploaded "${files[0].name}" to "${folderName}"`
          : `Uploaded ${files.length} files to "${folderName}"`,
      )
    } catch {
      // Global mutation error handler reports failed uploads.
    }
  }

  function handleDrop(e: DragEvent, folderId: string | null) {
    e.preventDefault()
    setRootDragOver(false)
    const files = Array.from(e.dataTransfer?.files ?? [])
    if (files.length > 0) {
      void uploadDroppedFiles(files, folderId)
      return
    }
    // A click that moved the pointer a little (see lib/dragClick), not a move.
    if (isClickDrag()) return
    const raw = e.dataTransfer.getData(DRAG_MIME)
    if (!raw) return
    const payload = JSON.parse(raw) as DragPayload
    moveToFolder(payload, folderId)
  }

  // One stable drop handler for every row, reading this render's tree through a ref.
  const dropRef = useRef(handleDrop)
  useLayoutEffect(() => {
    dropRef.current = handleDrop
  })
  const onDropOn = useCallback(
    (e: DragEvent, folderId: string | null) => dropRef.current(e, folderId),
    [],
  )

  return (
    <MoveContext.Provider value={setMoving}>
      <div
        className={clsx(
          'flex flex-col gap-0.5 rounded-sm px-2 transition-colors',
          rootDragOver && 'bg-raised/60 ring-1 ring-accent',
        )}
        onDragOver={(e) => {
          e.preventDefault()
          if (isFileDrag(e)) {
            e.dataTransfer.dropEffect = 'copy'
            setRootDragOver(true)
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setRootDragOver(false)
          }
        }}
        onDrop={(e) => handleDrop(e, null)}
      >
        <div className="mb-1 flex items-center justify-between px-1">
          <span className="text-xs font-medium text-muted">Notes</span>
          <div className="flex gap-0.5">
            <IconButton
              label="New folder"
              onClick={() => createFolder.mutate({ name: 'New folder', parent_id: null })}
            >
              <FolderPlus size={14} strokeWidth={1.5} />
            </IconButton>
            <IconButton
              label="New note"
              onClick={() =>
                createNote.mutate(
                  { title: uniqueNoteTitle('Untitled', notes, null), folder_id: null },
                  { onSuccess: (note) => navigate(`/notes/${note.id}`) },
                )
              }
            >
              <FilePlus size={14} strokeWidth={1.5} />
            </IconButton>
          </div>
        </div>

        <DailyNoteRow activeNoteId={activeNoteId} />

        {ideasNote && (
          <IdeasNoteRow
            note={ideasNote}
            active={ideasNote.id === activeNoteId}
            renaming={renaming === `note:${ideasNote.id}`}
            onStartRename={() => setRenaming(`note:${ideasNote.id}`)}
            onFinishRename={() => setRenaming(null)}
            onHide={() =>
              updateProfile.mutate(
                { ideas_note_hidden: true },
                {
                  onSuccess: () =>
                    toast.info('The Ideas note is hidden. You can show it again in Settings.'),
                },
              )
            }
          />
        )}

        {tree.roots.map((node) => (
          <FolderRow
            key={node.folder.id}
            node={node}
            depth={0}
            expanded={expanded}
            onToggle={toggle}
            renaming={renaming}
            setRenaming={setRenaming}
            onStartRenameNote={startRenameNote}
            onFinishRename={finishRename}
            onDeleteNote={deleteNote}
            onOpenNote={openNote}
            activeNoteId={activeNoteId}
            onDropOn={onDropOn}
          />
        ))}

        {tree.rootNotes.map((note) => (
          <NoteRow
            key={note.id}
            note={note}
            depth={0}
            active={note.id === activeNoteId}
            renaming={renaming === `note:${note.id}`}
            onStartRename={startRenameNote}
            onFinishRename={finishRename}
            onDelete={deleteNote}
            onOpen={openNote}
            onDropOn={onDropOn}
          />
        ))}

        {!ideasNote && tree.roots.length === 0 && tree.rootNotes.length === 0 && (
          <p className="px-1 py-2 text-sm text-muted">No notes yet.</p>
        )}
      </div>
      <MoveDialog
        payload={moving}
        tree={tree}
        onClose={() => setMoving(null)}
        onMove={(payload, folderId) => {
          moveToFolder(payload, folderId)
          setMoving(null)
        }}
      />
    </MoveContext.Provider>
  )
}

function folderOptions(
  nodes: FolderNode[],
  exclude: string | null,
  prefix = '',
): { id: string; path: string }[] {
  return nodes.flatMap((node) => {
    if (node.folder.id === exclude) return [] // a folder can't move into itself or below
    const path = prefix ? `${prefix} / ${node.folder.name}` : node.folder.name
    return [{ id: node.folder.id, path }, ...folderOptions(node.children, exclude, path)]
  })
}

function MoveDialog({
  payload,
  tree,
  onClose,
  onMove,
}: {
  payload: DragPayload | null
  tree: ReturnType<typeof buildTree>
  onClose: () => void
  onMove: (payload: DragPayload, folderId: string | null) => void
}) {
  const [target, setTarget] = useState('')
  const options = folderOptions(tree.roots, payload?.type === 'folder' ? payload.id : null)

  return (
    <Dialog
      open={payload !== null}
      onOpenChange={(open) => {
        if (!open) {
          setTarget('')
          onClose()
        }
      }}
      title={payload?.type === 'folder' ? 'Move folder' : 'Move note'}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (payload) onMove(payload, target || null)
          setTarget('')
        }}
      >
        <label className="flex flex-col gap-1.5 text-sm text-muted">
          Destination
          <select
            data-autofocus
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="h-9.5 rounded-sm border border-line bg-raised px-2.5 text-sm text-text outline-none transition-colors hover:border-line-strong focus-visible:border-glacier"
          >
            <option value="">Top level</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.path}
              </option>
            ))}
          </select>
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Move
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

function findFolderNode(nodes: FolderNode[], id: string): FolderNode | null {
  for (const node of nodes) {
    if (node.folder.id === id) return node
    const found = findFolderNode(node.children, id)
    if (found) return found
  }
  return null
}

const FolderRow = memo(function FolderRow({
  node,
  depth,
  expanded,
  onToggle,
  renaming,
  setRenaming,
  onStartRenameNote,
  onFinishRename,
  onDeleteNote,
  onOpenNote,
  activeNoteId,
  onDropOn,
}: {
  node: FolderNode
  depth: number
  expanded: Set<string>
  onToggle: (id: string) => void
  renaming: string | null
  setRenaming: (id: string | null) => void
  onStartRenameNote: (noteId: string) => void
  onFinishRename: () => void
  onDeleteNote: (noteId: string) => void
  onOpenNote: (noteId: string) => void
  activeNoteId: string | undefined
  onDropOn: (e: DragEvent, folderId: string | null) => void
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isOpen = expanded.has(node.folder.id)
  const isRenaming = renaming === `folder:${node.folder.id}`
  const createFolder = useCreateFolder()
  const createNote = useCreateNote()
  const updateFolder = useUpdateFolder()
  const deleteFolder = useDeleteFolder()
  const startMove = useContext(MoveContext)
  const [dragOver, setDragOver] = useState(false)

  const items: DropdownMenuItem[] = [
    {
      label: 'New note',
      icon: FilePlus,
      onSelect: () =>
        createNote.mutate(
          {
            // Read when picked, not subscribed to: a row re-rendering on every note-list
            // refetch would undo the tree's memoization.
            title: uniqueNoteTitle(
              'Untitled',
              queryClient.getQueryData<NoteSummary[]>(notesKey()) ?? [],
              node.folder.id,
            ),
            folder_id: node.folder.id,
          },
          { onSuccess: (note) => navigate(`/notes/${note.id}`) },
        ),
    },
    {
      label: 'New subfolder',
      icon: FolderPlus,
      onSelect: () => createFolder.mutate({ name: 'New folder', parent_id: node.folder.id }),
    },
    { label: 'Rename', icon: Pencil, onSelect: () => setRenaming(`folder:${node.folder.id}`) },
    {
      label: 'Move to…',
      icon: FolderIcon,
      onSelect: () => startMove({ type: 'folder', id: node.folder.id }),
    },
    {
      label: 'Delete',
      icon: Trash2,
      danger: true,
      onSelect: async () => {
        const ok = await confirmAction({
          title: 'Delete folder?',
          description: `"${node.folder.name}" and everything inside it will be moved to the trash.`,
          confirmLabel: 'Delete',
          danger: true,
        })
        if (ok) deleteFolder.mutate(node.folder.id)
      },
    },
  ]

  function submitRename(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const input = e.currentTarget.elements.namedItem('name') as HTMLInputElement
    const name = input.value.trim()
    if (name) updateFolder.mutate({ id: node.folder.id, name })
    setRenaming(null)
  }

  return (
    <div>
      <RowContextMenu
        label={`Actions for ${node.folder.name}`}
        items={items}
        menuDisabled={isRenaming}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(
            DRAG_MIME,
            JSON.stringify({ type: 'folder', id: node.folder.id } satisfies DragPayload),
          )
        }}
        onDragOver={(e) => {
          e.preventDefault()
          e.stopPropagation()
          if (isFileDrag(e)) e.dataTransfer.dropEffect = 'copy'
          setDragOver(true)
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setDragOver(false)
          }
        }}
        onDrop={(e) => {
          e.stopPropagation()
          setDragOver(false)
          onDropOn(e, node.folder.id)
        }}
        className={clsx(
          'ui-nav-item group relative flex items-center gap-1 rounded-sm px-1 py-1 text-sm text-text hover:bg-raised',
          dragOver && 'bg-raised ring-1 ring-accent',
        )}
        style={{ paddingLeft: depth * 14 + 4 }}
      >
        {/* Mouse shortcut only: the folder name button next to it is the accessible,
            larger toggle (with aria-expanded), so this one stays out of the tab order. */}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => onToggle(node.folder.id)}
          className="shrink-0"
        >
          <ChevronRight
            size={14}
            strokeWidth={1.5}
            className={clsx('text-muted transition-transform', isOpen && 'rotate-90')}
          />
        </button>
        <FolderIcon size={14} strokeWidth={1.5} className="shrink-0 text-muted" />
        {isRenaming ? (
          <form onSubmit={submitRename} className="flex-1">
            <input
              name="name"
              autoFocus
              defaultValue={node.folder.name}
              onBlur={() => setRenaming(null)}
              className="w-full rounded-[var(--r-xs)] border border-glacier bg-raised px-1.5 text-sm text-text outline-none"
            />
          </form>
        ) : (
          <button
            type="button"
            onClick={() => onToggle(node.folder.id)}
            aria-expanded={isOpen}
            className="row-link flex-1 truncate text-left"
          >
            {node.folder.name}
          </button>
        )}
        <span className="reveal-on-hover relative z-10">
          <DropdownMenu
            items={items}
            trigger={
              <IconButton label={`Actions for ${node.folder.name}`} className="h-6 w-6">
                <MoreHorizontal size={13} strokeWidth={1.5} />
              </IconButton>
            }
          />
        </span>
      </RowContextMenu>

      {isOpen && (
        <div>
          {node.children.map((child) => (
            <FolderRow
              key={child.folder.id}
              node={child}
              depth={depth + 1}
              expanded={expanded}
              onToggle={onToggle}
              renaming={renaming}
              setRenaming={setRenaming}
              onStartRenameNote={onStartRenameNote}
              onFinishRename={onFinishRename}
              onDeleteNote={onDeleteNote}
              onOpenNote={onOpenNote}
              activeNoteId={activeNoteId}
              onDropOn={onDropOn}
            />
          ))}
          {node.notes.map((note) => (
            <NoteRow
              key={note.id}
              note={note}
              depth={depth + 1}
              active={note.id === activeNoteId}
              renaming={renaming === `note:${note.id}`}
              onStartRename={onStartRenameNote}
              onFinishRename={onFinishRename}
              onDelete={onDeleteNote}
              onOpen={onOpenNote}
              onDropOn={onDropOn}
            />
          ))}
        </div>
      )}
    </div>
  )
})

const NoteRow = memo(function NoteRow({
  note,
  depth,
  active,
  renaming,
  onStartRename,
  onFinishRename,
  onDelete,
  onOpen,
  onDropOn,
}: {
  note: NoteSummary
  depth: number
  active: boolean
  renaming: boolean
  onStartRename: (noteId: string) => void
  onFinishRename: () => void
  onDelete: (noteId: string) => void
  onOpen: (noteId: string) => void
  onDropOn: (e: DragEvent, folderId: string | null) => void
}) {
  const prefetchNote = usePrefetchNote()

  const startMove = useContext(MoveContext)
  const open = () => onOpen(note.id)

  const items: DropdownMenuItem[] = [
    { label: 'Rename', icon: Pencil, onSelect: () => onStartRename(note.id) },
    {
      label: 'Move to…',
      icon: FolderIcon,
      onSelect: () => startMove({ type: 'note', id: note.id }),
    },
    { label: 'Delete', icon: Trash2, danger: true, onSelect: () => onDelete(note.id) },
  ]

  return (
    <RowContextMenu
      label={`Actions for ${note.title}`}
      items={[{ label: 'Open', icon: File, onSelect: open }, ...items]}
      menuDisabled={renaming}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(
          DRAG_MIME,
          JSON.stringify({ type: 'note', id: note.id } satisfies DragPayload),
        )
      }}
      // Dropping onto a note means "into that note's folder" — before, the drop fell
      // through to the tree and moved a nested note to the top level.
      onDragOver={(e) => {
        e.preventDefault()
        e.stopPropagation()
        if (isFileDrag(e)) e.dataTransfer.dropEffect = 'copy'
      }}
      onDrop={(e) => {
        e.stopPropagation()
        onDropOn(e, note.folder_id)
      }}
      // Load the note while the pointer is on its way to clicking it, so the editor
      // opens with content instead of a blank pane waiting on the request.
      onPointerEnter={() => prefetchNote(note.id)}
      onFocus={() => prefetchNote(note.id)}
      data-active={active || undefined}
      className={clsx(
        'ui-nav-item group relative flex items-center gap-1 rounded-sm px-1 py-1 text-sm hover:bg-raised',
        active ? 'bg-raised font-semibold text-text' : 'text-muted',
      )}
      style={{ paddingLeft: depth * 14 + 22 }}
    >
      <File size={14} strokeWidth={1.5} className="shrink-0" />
      {renaming ? (
        <NoteRenameForm note={note} onDone={onFinishRename} />
      ) : (
        <button type="button" onClick={open} className="row-link flex-1 truncate text-left">
          {note.title}
        </button>
      )}
      <span className="reveal-on-hover relative z-10">
        <DropdownMenu
          items={items}
          trigger={
            <IconButton label={`Actions for ${note.title}`} className="h-6 w-6">
              <MoreHorizontal size={13} strokeWidth={1.5} />
            </IconButton>
          }
        />
      </span>
    </RowContextMenu>
  )
})

/** The Ideas note, pinned at the top: it can't be moved or deleted, only hidden (brought
 * back in Settings). */
/** Opens today's daily note — the "Дневник" note the Telegram bot's /daily writes to —
 * creating it (and the folder) on first use. */
function DailyNoteRow({ activeNoteId }: { activeNoteId: string | undefined }) {
  const navigate = useNavigate()
  const openDaily = useOpenDailyNote()
  const [todayNoteId, setTodayNoteId] = useState<string | null>(null)
  const active = todayNoteId !== null && todayNoteId === activeNoteId

  return (
    <div
      data-active={active || undefined}
      className={clsx(
        'ui-nav-item group relative flex items-center gap-1 rounded-sm px-1 py-1 text-sm hover:bg-raised',
        active ? 'bg-raised font-semibold text-text' : 'text-muted',
      )}
      style={{ paddingLeft: 22 }}
    >
      <Calendar size={14} strokeWidth={1.5} className="shrink-0" />
      <button
        type="button"
        disabled={openDaily.isPending}
        onClick={() =>
          openDaily.mutate(undefined, {
            onSuccess: (note) => {
              setTodayNoteId(note.id)
              navigate(`/notes/${note.id}`)
            },
          })
        }
        className="row-link flex-1 truncate text-left"
      >
        Daily note
      </button>
    </div>
  )
}

function IdeasNoteRow({
  note,
  active,
  renaming,
  onStartRename,
  onFinishRename,
  onHide,
}: {
  note: NoteSummary
  active: boolean
  renaming: boolean
  onStartRename: () => void
  onFinishRename: () => void
  onHide: () => void
}) {
  const navigate = useNavigate()
  const prefetchNote = usePrefetchNote()
  const open = () => navigate(`/notes/${note.id}`)

  const items: DropdownMenuItem[] = [
    { label: 'Rename', icon: Pencil, onSelect: onStartRename },
    { label: 'Hide', onSelect: onHide },
  ]

  return (
    <RowContextMenu
      label={`Actions for ${note.title}`}
      items={[{ label: 'Open', icon: File, onSelect: open }, ...items]}
      menuDisabled={renaming}
      // Not a drop target: a drop here falls through to the tree (the top level).
      onPointerEnter={() => prefetchNote(note.id)}
      onFocus={() => prefetchNote(note.id)}
      data-active={active || undefined}
      className={clsx(
        'ui-nav-item group relative flex items-center gap-1 rounded-sm px-1 py-1 text-sm hover:bg-raised',
        active ? 'bg-raised font-semibold text-text' : 'text-muted',
      )}
      style={{ paddingLeft: 22 }}
    >
      <Lightbulb size={14} strokeWidth={1.5} className="shrink-0" />
      {renaming ? (
        <NoteRenameForm note={note} onDone={onFinishRename} />
      ) : (
        <button type="button" onClick={open} className="row-link flex-1 truncate text-left">
          {note.title}
        </button>
      )}
      <span className="reveal-on-hover relative z-10">
        <DropdownMenu
          items={items}
          trigger={
            <IconButton label={`Actions for ${note.title}`} className="h-6 w-6">
              <MoreHorizontal size={13} strokeWidth={1.5} />
            </IconButton>
          }
        />
      </span>
    </RowContextMenu>
  )
}

function NoteRenameForm({ note, onDone }: { note: NoteSummary; onDone: () => void }) {
  const updateNote = useUpdateNote(note.id)

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const input = e.currentTarget.elements.namedItem('title') as HTMLInputElement
    const title = input.value.trim()
    if (title) updateNote.mutate({ version: note.version, title })
    onDone()
  }

  return (
    <form onSubmit={submit} className="flex-1">
      <input
        name="title"
        autoFocus
        defaultValue={note.title}
        onBlur={onDone}
        className="w-full rounded-[var(--r-xs)] border border-glacier bg-raised px-1.5 text-sm text-text outline-none"
      />
    </form>
  )
}
