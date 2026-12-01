import { memo, useState } from 'react'
import { clsx } from 'clsx'
import { Check, Flag, ListTodo, Repeat } from '@/design/icons'
import { RowContextMenu } from '@/design/components/RowContextMenu'
import { ApiError } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { useCompleteTask, useReopenTask } from '@/features/tasks/hooks'
import { useToday } from '@/features/tasks/useToday'
import { PRIORITY_COLOR_VAR } from '@/features/tasks/priority'
import { CompleteSubtasksDialog } from '@/features/tasks/CompleteSubtasksDialog'
import type { Task } from '@/lib/types'

function isOverdue(task: Task, today: string): boolean {
  if (task.status === 'done' || !task.due_date) return false
  return task.due_date < today
}

/** Memoized: unchanged tasks keep their object identity across refetches, so opening a
 * task or completing one re-renders just the rows that changed. */
export const TaskRow = memo(function TaskRow({
  task,
  onOpen,
}: {
  task: Task
  onOpen: (task: Task) => void
}) {
  const completeTask = useCompleteTask()
  const reopenTask = useReopenTask()
  const today = useToday()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const done = task.status === 'done'

  async function handleToggle() {
    if (done) {
      reopenTask.mutate(task.id)
      return
    }
    try {
      await completeTask.mutateAsync({ id: task.id })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setConfirmOpen(true)
      }
      // Anything else is already reported by the global mutation error toast.
    }
  }

  return (
    <RowContextMenu
      label={`Actions for ${task.title}`}
      items={[
        { label: 'Open', icon: ListTodo, onSelect: () => onOpen(task) },
        {
          label: done ? 'Reopen' : 'Mark as done',
          icon: done ? Repeat : Check,
          onSelect: handleToggle,
        },
      ]}
      className="ui-task-row group relative flex items-start gap-2.5 rounded-sm px-3 py-2 transition-colors duration-150 hover:bg-raised/70"
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-label={done ? 'Mark as not done' : 'Mark as done'}
        data-checked={done || undefined}
        className={clsx(
          'ui-check touch-target relative z-10 mt-0.5 h-4 w-4 shrink-0 border transition-colors duration-150',
          done ? 'border-glacier bg-glacier' : 'border-(--line-strong) hover:border-glacier',
        )}
      />

      <button
        type="button"
        onClick={() => onOpen(task)}
        className="row-link min-w-0 flex-1 text-left"
      >
        <div className="flex items-center gap-1.5">
          {task.priority !== 'none' && (
            <Flag
              size={12}
              strokeWidth={2}
              style={{ color: PRIORITY_COLOR_VAR[task.priority as 'low' | 'medium' | 'high'] }}
              className="shrink-0"
            />
          )}
          <span
            className={clsx(
              'truncate text-sm',
              done ? 'done' : 'text-text',
            )}
          >
            {task.title}
          </span>
          {task.subtask_total_count > 0 && (
            <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
              {task.subtask_done_count}/{task.subtask_total_count}
            </span>
          )}
        </div>
        {(task.due_date || task.tags.length > 0) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
            {task.due_date && (
              <span
                className={clsx(
                  'font-mono text-[11px] tabular-nums',
                  isOverdue(task, today) ? 'text-coral' : 'text-muted',
                )}
              >
                {formatDate(task.due_date)}
                {task.due_time && ` ${task.due_time.slice(0, 5)}`}
              </span>
            )}
            {task.tags.map((tag) => (
              <span key={tag} className="tag fill">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </button>

      <CompleteSubtasksDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={() => completeTask.mutate({ id: task.id, completeSubtasks: true })}
      />
    </RowContextMenu>
  )
})
