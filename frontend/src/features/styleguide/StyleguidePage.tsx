import { useState } from 'react'
import { sceneUrl } from '@/assets/scenes'
import { Button } from '@/design/components/Button'
import { Dialog } from '@/design/components/Dialog'
import { DropdownMenu } from '@/design/components/DropdownMenu'
import { IconButton } from '@/design/components/IconButton'
import { Switch } from '@/design/components/Switch'
import { Tabs } from '@/design/components/Tabs'
import { ThemeToggle } from '@/design/components/ThemeToggle'
import { Tooltip } from '@/design/components/Tooltip'
import { Vivi } from '@/design/components/Vivi'
import { Plus, Trash2 } from '@/design/icons'
import { useResolvedTheme } from '@/lib/theme'

const colorTokens = [
  ['bg', 'Page background'],
  ['surface', 'Surface'],
  ['raised', 'Raised track'],
  ['key', 'TE keycap'],
  ['oled', 'OLED well'],
  ['line', 'Hairline'],
  ['line-strong', 'Strong line'],
  ['text', 'Primary text'],
  ['muted', 'Muted'],
  ['glacier', 'Glacier'],
  ['coral', 'Coral'],
  ['ochre', 'Ochre'],
  ['sky', 'Sky'],
] as const

const priorityTokens = [
  ['priority-low', 'Low'],
  ['priority-medium', 'Medium'],
  ['priority-high', 'High'],
] as const

const categoryInks = [
  ['c-bi', 'bi · Glacier'],
  ['c-fn', 'fn · Sky'],
  ['c-type', 'type · Ochre'],
  ['c-prop', 'prop · Coral'],
  ['c-kw', 'kw · Violet'],
] as const

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-border py-8 first:pt-0 last:border-b-0">
      <h2 className="h3 mb-4 text-text">{title}</h2>
      {children}
    </section>
  )
}

function Swatch({ token, label }: { token: string; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="h-10 w-10 shrink-0 rounded-sm border border-line-strong"
        style={{ background: `var(--${token})` }}
      />
      <div>
        <div className="text-sm font-medium text-text">{label}</div>
        <div className="font-mono text-xs text-muted">--{token}</div>
      </div>
    </div>
  )
}

export default function StyleguidePage() {
  const [switchOn, setSwitchOn] = useState(true)
  const theme = useResolvedTheme()

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="h1 text-text">
            Oatis <span className="hl-coral">v3.0</span>
          </h1>
          <p className="mt-1 text-sm text-muted">
            Carbon &amp; Field — tactile industrial hardware and pixel brand layer.
          </p>
        </div>
        <ThemeToggle />
      </header>

      <Section title="Brand layer & OLED well">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.5fr_1fr]">
          <div
            className="scene relative flex min-h-56 items-end overflow-hidden p-5"
            style={{ backgroundImage: `url(${sceneUrl('ring', theme, 'wide-5')})` }}
          >
            <div className="glass relative z-10 max-w-sm rounded-md p-4">
              <p className="px text-sm lowercase text-text">nook</p>
              <p className="mt-1.5 font-(family-name:--font-prose) text-sm text-(--prose)">
                Cosmic Bayer 4x4 dither scene paired with selective liquid glass.
              </p>
            </div>
          </div>
          <div className="panel flex flex-col items-center justify-center gap-3 p-6 text-center">
            <Vivi state="idle" />
            <p className="font-(family-name:--font-prose) text-sm text-muted">
              Vivi inside a recessed <span className="mono">.oled</span> display well.
            </p>
          </div>
        </div>
      </Section>

      <Section title="Color & themes">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {colorTokens.map(([token, label]) => (
            <Swatch key={token} token={token} label={label} />
          ))}
        </div>
      </Section>

      <Section title="Category inks & priority">
        <div className="mb-5 flex flex-wrap gap-6">
          {priorityTokens.map(([token, label]) => (
            <Swatch key={token} token={token} label={label} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {categoryInks.map(([cls, label]) => (
            <div key={cls} className={`event ${cls} flex items-center gap-2`}>
              <span className="cat" />
              <span className="tag fill">{label}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography">
        <h1 className="h1 text-text">
          IBM Plex Sans <span className="hl-coral">heading</span>
        </h1>
        <h2 className="h2 mt-2 text-text">Section heading with tight tracking</h2>
        <h3 className="h3 mt-2 text-text">Subheading</h3>
        <p className="mt-4 text-base text-text">
          UI copy uses IBM Plex Sans at 15px / 1.55. Быстрая коричневая лиса перепрыгивает через
          ленивую собаку.
        </p>
        <p className="mt-2 text-sm text-muted">Muted text for secondary metadata.</p>
        <p className="prose mt-4">
          Long-form prose, notes, and Vivi replies use Literata at 16.5px / 1.7.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <pre className="oled m-0 px-4 py-3 font-mono text-xs text-(--oled-text)">
            const nook = &quot;carbon-and-field&quot;;
          </pre>
          <span className="px text-lg lowercase text-text">nook</span>
        </div>
      </Section>

      <Section title="Tactile keycaps">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="soft">Soft</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="secondary" disabled>
            Disabled
          </Button>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <Tooltip label="Add item">
            <IconButton label="Add">
              <Plus size={16} strokeWidth={1.5} />
            </IconButton>
          </Tooltip>
          <Tooltip label="Delete item">
            <IconButton label="Delete">
              <Trash2 size={16} strokeWidth={1.5} />
            </IconButton>
          </Tooltip>
        </div>
      </Section>

      <Section title="Controls & progress">
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <Switch checked={switchOn} onCheckedChange={setSwitchOn} label="Notifications" />
            <span className="text-sm text-muted">Notifications {switchOn ? 'on' : 'off'}</span>
          </div>
          <div className="max-w-xs">
            <input
              aria-label="Sample input"
              placeholder="Hardware input field"
              className="h-[38px] w-full rounded-sm border px-3 text-sm outline-none"
            />
          </div>
          <div className="flex max-w-sm flex-col gap-2.5">
            <div className="progress">
              <i style={{ width: '68%' }} />
            </div>
            <div className="progress warn">
              <i style={{ width: '35%' }} />
            </div>
          </div>
        </div>
      </Section>

      <Section title="Tabs">
        <Tabs
          items={[
            {
              value: 'a',
              label: 'List',
              content: <p className="text-sm text-muted">List view content.</p>,
            },
            {
              value: 'b',
              label: 'Calendar',
              content: <p className="text-sm text-muted">Calendar view content.</p>,
            },
          ]}
        />
      </Section>

      <Section title="Overlays">
        <div className="flex gap-3">
          <Dialog
            trigger={<Button variant="secondary">Open dialog</Button>}
            title="Delete list"
            description="Tasks in this list will move to Inbox."
          >
            <div className="flex justify-end gap-2">
              <Button variant="ghost">Cancel</Button>
              <Button variant="danger">Delete</Button>
            </div>
          </Dialog>
          <DropdownMenu
            trigger={<Button variant="secondary">Open menu</Button>}
            items={[{ label: 'Rename' }, { label: 'Duplicate' }, { label: 'Delete', danger: true }]}
          />
        </div>
      </Section>
    </div>
  )
}
