import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { clsx } from 'clsx'
import { FileText, Repeat, SkipForward, Trash2, X } from '@/design/icons'
import { DateField, TimeField } from '@/design/components/DateTimeFields'
import { Dialog } from '@/design/components/Dialog'
import { Tooltip } from '@/design/components/Tooltip'
import { ApiError } from '@/lib/api'
import { fuzzyFilter } from '@/lib/fuzzy'
import {
  useCompleteTask,
  useDeleteTask,
  useLinkNote,
  useReopenTask,
  useSkipTask,
  useTask,
  useTaskLists,
  useUnlinkNote,
  useUpdateTask,
} from '@/features/tasks/hooks'
import { useNotes } from '@/features/notes/hooks'
import { PRIORITY_COLOR_VAR, PRIORITY_LABEL } from '@/features/tasks/priority'
import { CompleteSubtasksDialog } from '@/features/tasks/CompleteSubtasksDialog'
import { QuickAdd } from '@/features/tasks/QuickAdd'
import { RecurrencePicker } from '@/features/tasks/RecurrencePicker'
import { ReminderFields } from '@/features/tasks/ReminderFields'
import { TagInput } from '@/features/tasks/TagInput'
import { describeRrule } from '@/features/tasks/recurrenceLabel'
import type { RecurrenceInput, Task, TaskDetail, TaskPriority } from '@/lib/types'
import { confirmAction } from '@/lib/confirm'

const selectClass = 'h-8 rounded-sm border px-2 text-sm outline-none'

function SubtaskRow({ subtask }: { subtask: Task }) {
  const completeTask = useCompleteTask()
  const reopenTask = useReopenTask()
  const deleteTask = useDeleteTask()
  const done = subtask.status === 'done'

  return (
    <div className="group flex items-center gap-2 rounded-sm px-2 py-1 transition-colors duration-150 hover:bg-raised/60">
      <button
        type="button"
        onClick={() =>
          done ? reopenTask.mutate(subtask.id) : completeTask.mutate({ id: subtask.id })
        }
        aria-label={done ? 'Mark as not done' : 'Mark as done'}
        data-checked={done || undefined}
        className="ui-check relative h-3.5 w-3.5 shrink-0 border transition-colors duration-150"
      />
      <span className={clsx('flex-1 truncate text-sm', done ? 'done' : 'text-text')}>
        {subtask.title}
      </span>
      <button
        type="button"
        onClick={() => deleteTask.mutate(subtask.id)}
        aria-label={`Delete ${subtask.title}`}
        className="shrink-0 text-muted reveal-on-hover hover:text-coral"
      >
        <Trash2 size={13} strokeWidth={1.5} />
      </button>
    </div>
  )
}

function LinkedNotesSection({ task }: { task: TaskDetail }) {
  const navigate = useNavigate()
  const notesQuery = useNotes()
  const linkNote = useLinkNote(task.id)
  const unlinkNote = useUnlinkNote(task.id)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)

  const linkedIds = useMemo(() => new Set(task.linked_notes.map((n) => n.id)), [task.linked_notes])
  const candidates = useMemo(
    () => (notesQuery.data ?? []).filter((n) => !linkedIds.has(n.id)),
    [notesQuery.data, linkedIds],
  )
  const results = fuzzyFilter(query, candidates, (n) => n.title).slice(0, 8)

  return (
    <div>
      <h3 className="mb-2 font-mono text-xs font-medium text-muted">Linked notes</h3>
      {task.linked_notes.length > 0 && (
        <div className="mb-1.5 flex flex-col gap-0.5">
          {task.linked_notes.map((note) => (
            <div
              key={note.id}
              className="group flex items-center gap-2 rounded-sm px-2 py-1 transition-colors duration-150 hover:bg-raised/60"
            >
              <button
                type="button"
                onClick={() => navigate(`/notes/${note.id}`)}
                className="flex flex-1 items-center gap-1.5 truncate text-left text-sm text-text"
              >
                <FileText size={13} strokeWidth={1.5} className="shrink-0 text-muted" />
                <span className="truncate">{note.title}</span>
              </button>
              <button
                type="button"
                onClick={() => unlinkNote.mutate(note.id)}
                aria-label={`Unlink ${note.title}`}
                className="shrink-0 text-muted reveal-on-hover hover:text-coral"
              >
                <X size={13} strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="relative">
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          placeholder="Link a note…"
          className="h-[34px] w-full rounded-sm border px-2.5 text-sm outline-none placeholder:text-muted"
        />
        {open && results.length > 0 && (
          <ul className="glass ui-menu absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-line-strong p-1">
            {results.map((note) => (
              <li key={note.id}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    linkNote.mutate(note.id)
                    setQuery('')
                    setOpen(false)
                  }}
                  className="ui-menu-item flex w-full items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-left text-sm text-text hover:bg-(--glacier-wash)"
                >
                  <FileText size={13} strokeWidth={1.5} className="shrink-0 text-muted" />
                  <span className="truncate">{note.title}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export function TaskDetailDialog({
  taskId,
  onOpenChange,
}: {
  taskId: string | null
  onOpenChange: (open: boolean) => void
}) {
  const taskQuery = useTask(taskId ?? undefined)
  const updateTask = useUpdateTask()
  const completeTask = useCompleteTask()
  const reopenTask = useReopenTask()
  const skipTask = useSkipTask()
  const deleteTask = useDeleteTask()
  const taskListsQuery = useTaskLists()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [recurrenceOpen, setRecurrenceOpen] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [loadedTaskId, setLoadedTaskId] = useState<string | null>(null)

  const task = taskQuery.data

  // Reset the editable fields whenever a different task loads, but not on every
  // background refetch of the same task — adjusted during render (React's documented
  // pattern) rather than in an effect, since it only needs to happen once per task id.
  if (task && loadedTaskId !== task.id) {
    setTitle(task.title)
    setDescription(task.description ?? '')
    setLoadedTaskId(task.id)
  }
  if (!task) return null

  // Title and description save on blur — but closing the dialog (Esc, the close button,
  // clicking outside) unmounts the fields without a blur event, so closing saves too.
  function saveTitle() {
    const trimmed = title.trim()
    if (trimmed && trimmed !== task!.title) updateTask.mutate({ id: task!.id, title: trimmed })
  }

  function saveDescription() {
    if (description !== (task!.description ?? '')) {
      updateTask.mutate({ id: task!.id, description })
    }
  }

  function handleOpenChange(open: boolean) {
    if (!open) {
      saveTitle()
      saveDescription()
    }
    onOpenChange(open)
  }

  async function handleToggleDone() {
    if (task!.status === 'done') {
      reopenTask.mutate(task!.id)
      return
    }
    try {
      await completeTask.mutateAsync({ id: task!.id })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setConfirmOpen(true)
      }
      // Anything else is already reported by the global mutation error toast.
    }
  }

  const subtasksDone = task.subtasks.filter((s) => s.status === 'done').length

  return (
    <Dialog open={taskId !== null} onOpenChange={handleOpenChange} title="Task">
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-2.5">
          <button
            type="button"
            onClick={handleToggleDone}
            aria-label={task.status === 'done' ? 'Mark as not done' : 'Mark as done'}
            data-checked={task.status === 'done' || undefined}
            className="ui-check touch-target relative mt-1 h-4 w-4 shrink-0 border transition-colors duration-150"
          />
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={saveTitle}
            aria-label="Task title"
            maxLength={500}
            className={clsx(
              'w-full bg-transparent text-base font-medium outline-none',
              task.status === 'done' ? 'done' : 'text-text',
            )}
          />
        </div>

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onBlur={saveDescription}
          aria-label="Description"
          placeholder="Description (markdown)"
          rows={3}
          className="w-full resize-none rounded-sm border px-3 py-2 text-sm outline-none placeholder:text-muted"
        />

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Priority"
            value={task.priority}
            onChange={(e) =>
              updateTask.mutate({ id: task.id, priority: e.target.value as TaskPriority })
            }
            className={selectClass}
            style={
              task.priority !== 'none'
                ? { color: PRIORITY_COLOR_VAR[task.priority as 'low' | 'medium' | 'high'] }
                : undefined
            }
          >
            {(Object.keys(PRIORITY_LABEL) as TaskPriority[]).map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </option>
            ))}
          </select>

          <DateField
            label="Due date"
            value={task.due_date ?? ''}
            onChange={(date) =>
              date
                ? updateTask.mutate({ id: task.id, due_date: date })
                : updateTask.mutate({ id: task.id, clear_due_date: true })
            }
            className="h-8"
          />

          {task.due_date && (
            <TimeField
              label="Due time"
              value={task.due_time?.slice(0, 5) ?? ''}
              onChange={(time) =>
                time
                  ? updateTask.mutate({ id: task.id, due_time: `${time}:00` })
                  : updateTask.mutate({ id: task.id, clear_due_time: true })
              }
              className="h-8"
            />
          )}

          {!task.parent_id && (
            <select
              aria-label="List"
              value={task.list_id}
              onChange={(e) => updateTask.mutate({ id: task.id, list_id: e.target.value })}
              className={selectClass}
            >
              {taskListsQuery.data?.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          )}

          {task.due_date && task.due_time && (
            <Tooltip label={task.is_recurring ? 'Change repeat' : 'Repeat this task'}>
              <button
                type="button"
                onClick={() => setRecurrenceOpen(true)}
                className={clsx(
                  'flex h-8 items-center gap-1.5 rounded-sm border px-2.5 text-sm transition-colors duration-150',
                  task.is_recurring
                    ? 'border-glacier bg-(--glacier-wash) text-glacier'
                    : 'border-line text-muted hover:border-(--line-strong) hover:text-text',
                )}
              >
                <Repeat size={13} strokeWidth={1.5} />
                {task.is_recurring && task.rrule ? describeRrule(task.rrule) : 'Repeat'}
              </button>
            </Tooltip>
          )}

          {task.is_recurring && task.status === 'open' && (
            <Tooltip label="Skip this occurrence">
              <button
                type="button"
                onClick={() => skipTask.mutate(task.id)}
                className="flex h-8 items-center gap-1.5 rounded-sm border border-line px-2.5 text-sm text-muted transition-colors duration-150 hover:border-(--line-strong) hover:text-text"
              >
                <SkipForward size={13} strokeWidth={1.5} />
                Skip
              </button>
            </Tooltip>
          )}
        </div>

        <TagInput tags={task.tags} onChange={(tags) => updateTask.mutate({ id: task.id, tags })} />

        <ReminderFields
          enabled={task.reminders_enabled}
          offsets={task.reminder_offsets}
          hasDueDate={task.due_date !== null}
          timed={task.due_time !== null}
          recurring={task.is_recurring}
          onEnabledChange={(checked) =>
            updateTask.mutate({ id: task.id, reminders_enabled: checked })
          }
          onOffsetsChange={(offsets) =>
            updateTask.mutate(
              offsets === null
                ? { id: task.id, default_reminders: true }
                : { id: task.id, reminder_offsets: offsets },
            )
          }
        />

        {!task.parent_id && (
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="font-mono text-xs font-medium text-muted">Subtasks</h3>
              {task.subtasks.length > 0 && (
                <span className="font-mono text-xs tabular-nums text-muted">
                  {subtasksDone}/{task.subtasks.length}
                </span>
              )}
            </div>
            {task.subtasks.length > 0 && (
              <div className="progress mb-2.5">
                <i
                  style={{
                    width: `${Math.round((subtasksDone / task.subtasks.length) * 100)}%`,
                  }}
                />
              </div>
            )}
            <div className="flex flex-col gap-0.5">
              {task.subtasks.map((subtask) => (
                <SubtaskRow key={subtask.id} subtask={subtask} />
              ))}
            </div>
            <div className="mt-2">
              <QuickAdd parentId={task.id} />
            </div>
          </div>
        )}

        <LinkedNotesSection task={task} />

        <div className="flex justify-end border-t border-border pt-3">
          <button
            type="button"
            onClick={async () => {
              const ok = await confirmAction({
                title: 'Delete task?',
                description: `"${task.title}" and its subtasks will be deleted.`,
                confirmLabel: 'Delete',
                danger: true,
              })
              if (ok) {
                deleteTask.mutate(task.id)
                onOpenChange(false)
              }
            }}
            className="flex items-center gap-1.5 rounded-sm px-2 py-1 text-sm text-muted transition-colors duration-150 hover:bg-(--coral-wash) hover:text-coral"
          >
            <Trash2 size={14} strokeWidth={1.5} />
            Delete task
          </button>
        </div>
      </div>

      <CompleteSubtasksDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={() => completeTask.mutate({ id: task.id, completeSubtasks: true })}
      />

      <RecurrencePicker
        open={recurrenceOpen}
        onOpenChange={setRecurrenceOpen}
        hasExisting={task.is_recurring}
        onSave={(recurrence: RecurrenceInput) => updateTask.mutate({ id: task.id, recurrence })}
        onRemove={() => updateTask.mutate({ id: task.id, clear_recurrence: true })}
      />
    </Dialog>
  )
}
