import { useState } from 'react'
import { EmptyState } from '@/design/components/EmptyState'
import { Switch } from '@/design/components/Switch'
import { useElementSize } from '@/lib/useElementSize'
import { useFolders, useTags } from '@/features/notes/hooks'
import { useGraph } from '@/features/graph/hooks'
import { GraphCanvas, type ColorBy } from '@/features/graph/GraphCanvas'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

const selectClass =
  'h-8 rounded-sm border border-line bg-raised px-2.5 text-sm text-text outline-none transition-colors hover:border-line-strong focus-visible:border-glacier'

export default function GraphPage() {
  useDocumentTitle('Graph')
  const [folderId, setFolderId] = useState('')
  const [tag, setTag] = useState('')
  const [hideOrphans, setHideOrphans] = useState(false)
  const [showDangling, setShowDangling] = useState(true)
  const [colorBy, setColorBy] = useState<ColorBy>('folder')
  const [containerRef, size] = useElementSize<HTMLDivElement>()

  const foldersQuery = useFolders()
  const tagsQuery = useTags()
  const graphQuery = useGraph({
    folderId: folderId || undefined,
    tag: tag || undefined,
    hideOrphans,
    showDangling,
  })

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-4 border-b border-line px-6 py-3">
        <h1 className="h3 text-text">
          Note <span className="hl-coral">graph</span>
        </h1>

        <select
          value={folderId}
          onChange={(e) => setFolderId(e.target.value)}
          className={selectClass}
          aria-label="Filter by folder"
        >
          <option value="">All folders</option>
          {foldersQuery.data?.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>

        <select
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          className={selectClass}
          aria-label="Filter by tag"
        >
          <option value="">All tags</option>
          {tagsQuery.data?.map((t) => (
            <option key={t.name} value={t.name}>
              {t.name}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2 text-sm text-muted">
          <Switch
            checked={hideOrphans}
            onCheckedChange={setHideOrphans}
            label="Hide orphan notes"
          />
          Hide orphans
        </label>

        <label className="flex items-center gap-2 text-sm text-muted">
          <Switch
            checked={showDangling}
            onCheckedChange={setShowDangling}
            label="Show dangling links"
          />
          Show dangling
        </label>

        <div className="ui-segmented" role="group" aria-label="Color nodes by">
          {(['folder', 'tag'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setColorBy(mode)}
              aria-pressed={colorBy === mode}
              data-active={colorBy === mode}
              className="ui-segment px-2.5 py-1.5"
            >
              {mode === 'folder' ? 'Folder' : 'Tag'}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 p-4">
        <div ref={containerRef} className="h-full w-full">
          {graphQuery.data &&
            (graphQuery.data.nodes.length === 0 ? (
              <EmptyState title="No notes to graph yet" />
            ) : (
              size.height > 0 && (
                <GraphCanvas data={graphQuery.data} colorBy={colorBy} height={size.height} />
              )
            ))}
        </div>
      </div>
    </div>
  )
}
