import { useEffect } from 'react'
import { Outlet, NavLink, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  FileText,
  ListTodo,
  Network,
  Paperclip,
  Search,
  Trash2,
  Settings,
  Shield,
  PanelLeft,
  PanelRight,
  Menu,
  ChevronsUpDown,
  TriangleAlert,
} from '@/design/icons'
import { clsx } from 'clsx'
import { APP_NAME } from '@/lib/env'
import { useUIStore } from '@/lib/ui-store'
import { IconButton } from '@/design/components/IconButton'
import { ThemeToggle } from '@/design/components/ThemeToggle'
import { Tooltip } from '@/design/components/Tooltip'
import { DropdownMenu } from '@/design/components/DropdownMenu'
import { CommandPalette } from '@/features/shell/CommandPalette'
import { useCurrentUser, useLogout } from '@/features/auth/hooks'
import { ConnectionBanner } from '@/features/shell/ConnectionBanner'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { FolderTree } from '@/features/notes/FolderTree'
import { TagList } from '@/features/notes/TagList'
import { NoteContextPanel } from '@/features/notes/NoteContextPanel'
import { TaskListSidebar } from '@/features/tasks/TaskListSidebar'
import { prefetchCommonPages } from '@/app/prefetch'

const navItems = [
  { to: '/graph', label: 'Graph', icon: Network },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/attachments', label: 'Attachments', icon: Paperclip },
  { to: '/trash', label: 'Trash', icon: Trash2 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function AppShell() {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen)
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)
  const rightPanelOpen = useUIStore((s) => s.rightPanelOpen)
  const toggleRightPanel = useUIStore((s) => s.toggleRightPanel)
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen)
  const focusSearch = useUIStore((s) => s.focusSearch)
  const location = useLocation()
  const navigate = useNavigate()
  const { noteId } = useParams<{ noteId: string }>()
  const section = location.pathname.startsWith('/tasks') ? 'tasks' : 'notes'
  const { data: user } = useCurrentUser()
  const logout = useLogout()
  const isDesktop = useMediaQuery('(min-width: 768px)')
  // On phones the sidebar is a drawer over the page: while it's open the page behind it
  // is inert (no focus, no screen reader), and Esc closes it.
  const drawerOpen = sidebarOpen && !isDesktop
  const sheetOpen = rightPanelOpen && !isDesktop

  useEffect(() => {
    if (!drawerOpen && !sheetOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      if (drawerOpen) toggleSidebar()
      else if (sheetOpen) toggleRightPanel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen, sheetOpen, toggleSidebar, toggleRightPanel])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        navigate('/search')
        focusSearch()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigate, focusSearch])

  useEffect(() => prefetchCommonPages(), [])

  // Selecting a note/list on mobile should close the drawer it was picked from, the same
  // way a native app's nav drawer behaves — without this the destination renders behind
  // the still-open sidebar.
  useEffect(() => {
    if (window.innerWidth < 768 && useUIStore.getState().sidebarOpen) toggleSidebar()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run on navigation, not on every sidebarOpen/toggleSidebar identity change
  }, [location.pathname])

  const items =
    user?.role === 'admin'
      ? [...navItems, { to: '/admin', label: 'Admin', icon: Shield }]
      : navItems

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-bg text-text">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-(--overlay) md:hidden"
          onClick={toggleSidebar}
          aria-hidden="true"
        />
      )}
      <aside
        data-open={sidebarOpen || undefined}
        inert={!sidebarOpen}
        aria-label="Sidebar"
        className={clsx(
          'ui-sidebar fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-border bg-surface',
          'md:relative md:inset-auto',
          sidebarOpen
            ? 'translate-x-0 md:m-3 md:rounded-md md:border'
            : '-translate-x-full md:w-0 md:translate-x-0 md:overflow-hidden md:border-r-0',
        )}
      >
        <div className="flex items-center justify-between px-3.5 py-3">
          <span className="px text-base lowercase text-text">{APP_NAME.toLowerCase()}</span>
          <IconButton label="Collapse sidebar" onClick={toggleSidebar} className="max-md:hidden">
            <PanelLeft size={16} strokeWidth={1.5} />
          </IconButton>
        </div>

        <div className="px-3">
          <div className="ui-fluid-segments w-full [--segment-count:2]">
            <NavLink
              to="/notes"
              aria-current={section === 'notes' ? 'page' : undefined}
              className="flex h-8 items-center justify-center gap-1.5 px-2 text-sm font-semibold"
            >
              <FileText size={15} strokeWidth={1.5} />
              Notes
            </NavLink>
            <NavLink
              to="/tasks"
              aria-current={section === 'tasks' ? 'page' : undefined}
              className="flex h-8 items-center justify-center gap-1.5 px-2 text-sm font-semibold"
            >
              <ListTodo size={15} strokeWidth={1.5} />
              Tasks
            </NavLink>
          </div>
        </div>

        <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
          {section === 'notes' ? (
            <>
              <FolderTree />
              <TagList />
            </>
          ) : (
            <TaskListSidebar />
          )}
        </div>

        <nav aria-label="Workspace" className="shrink-0 border-t border-border px-2 py-2">
          <ul className="flex flex-col gap-0.5">
            {items.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    clsx(
                      'nav-item ui-nav-item flex items-center gap-2.5 text-sm',
                      isActive && 'on',
                    )
                  }
                >
                  <Icon size={16} strokeWidth={1.5} />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {user && (
          <div className="border-t border-border px-2 py-2">
            <DropdownMenu
              trigger={
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-sm text-text transition-colors duration-150 hover:bg-raised"
                >
                  <span className="truncate font-medium">{user.username}</span>
                  <ChevronsUpDown size={14} strokeWidth={1.5} className="text-muted" />
                </button>
              }
              items={[{ label: 'Log out', onSelect: () => logout.mutate() }]}
            />
          </div>
        )}

        <div className="flex items-center justify-between border-t border-border px-3 py-2.5">
          <ThemeToggle />
          <Tooltip label="Command palette (Ctrl/Cmd+K)">
            <IconButton label="Open command palette" onClick={() => setCommandPaletteOpen(true)}>
              <Search size={16} strokeWidth={1.5} />
            </IconButton>
          </Tooltip>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col" inert={drawerOpen || sheetOpen}>
        <header className="ui-topbar flex h-12 shrink-0 items-center justify-between border-b border-border px-4">
          <IconButton
            label="Open menu"
            onClick={toggleSidebar}
            className={sidebarOpen ? 'md:hidden' : 'inline-flex'}
          >
            <Menu size={18} strokeWidth={1.5} />
          </IconButton>
          <span className="px text-sm lowercase text-text md:hidden">
            {APP_NAME.toLowerCase()}
          </span>
          <span className="hidden flex-1 md:block" />
          <IconButton
            label="Toggle context panel"
            onClick={toggleRightPanel}
            active={rightPanelOpen}
          >
            <PanelRight size={16} strokeWidth={1.5} />
          </IconButton>
        </header>

        <ConnectionBanner />

        {user?.telegram_blocked && (
          <div className="flex shrink-0 items-center gap-2.5 border-b border-coral/30 bg-(--coral-wash) px-4 py-2 text-sm text-coral">
            <TriangleAlert size={15} strokeWidth={1.5} className="shrink-0" />
            <span className="flex-1">
              {APP_NAME} can&apos;t send Telegram reminders — you&apos;ve blocked the bot.
            </span>
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="shrink-0 font-medium underline underline-offset-2 hover:opacity-80"
            >
              Unblock in Telegram
            </button>
          </div>
        )}

        <div className="flex min-h-0 flex-1">
          <main className="min-w-0 flex-1 overflow-y-auto">
            <Outlet />
          </main>

          <aside
            className={clsx(
              'hidden shrink-0 flex-col border-l border-border bg-surface transition-[width] duration-(--motion-overlay) ease-(--ease-standard) md:flex',
              rightPanelOpen ? 'w-72' : 'w-0 overflow-hidden',
            )}
          >
            {rightPanelOpen && isDesktop && <ContextPanelContent noteId={noteId} />}
          </aside>
        </div>
      </div>

      {rightPanelOpen && (
        <div
          className="fixed inset-0 z-30 bg-(--overlay) md:hidden"
          onClick={toggleRightPanel}
          aria-hidden="true"
        />
      )}
      <div
        className={clsx(
          'fixed inset-x-0 bottom-0 z-40 flex max-h-[70vh] flex-col rounded-t-md border-t border-border bg-surface',
          'transition-transform duration-(--motion-overlay) ease-(--ease-standard) md:hidden',
          rightPanelOpen ? 'translate-y-0' : 'translate-y-full',
        )}
      >
        <div className="flex justify-center pt-2">
          <div className="h-1 w-10 rounded-xs bg-(--line-strong)" />
        </div>
        {/* Only one copy of the panel is ever mounted (its graph/backlink queries aren't
            free), and only while it's actually open. */}
        {rightPanelOpen && !isDesktop && <ContextPanelContent noteId={noteId} />}
      </div>

      <CommandPalette />
    </div>
  )
}

function ContextPanelContent({ noteId }: { noteId?: string }) {
  return (
    <>
      <div className="border-b border-border px-3.5 py-3">
        <span className="font-mono text-xs text-muted">Context</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {noteId ? (
          <NoteContextPanel noteId={noteId} />
        ) : (
          <p className="px-3.5 py-3 text-sm text-muted">
            Backlinks, linked tasks and the outline will appear here.
          </p>
        )}
      </div>
    </>
  )
}
