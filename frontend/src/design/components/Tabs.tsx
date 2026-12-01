import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import * as RadixTabs from '@radix-ui/react-tabs'
import { clsx } from 'clsx'

export interface TabItem {
  value: string
  label: string
  content: ReactNode
}

export function Tabs({
  items,
  defaultValue,
  value: controlledValue,
  onValueChange,
}: {
  items: TabItem[]
  defaultValue?: string
  value?: string
  onValueChange?: (value: string) => void
}) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? items[0]?.value ?? '')
  const activeValue = controlledValue ?? uncontrolledValue
  const listRef = useRef<HTMLDivElement>(null)
  const [indicator, setIndicator] = useState<{
    left: number
    top: number
    width: number
    height: number
  } | null>(null)

  const measure = useCallback(() => {
    const list = listRef.current
    if (!list) return
    const active = list.querySelector<HTMLElement>('[data-state="active"]')
    if (!active || !list.clientWidth) {
      setIndicator(null)
      return
    }
    setIndicator({
      left: active.offsetLeft,
      top: active.offsetTop,
      width: active.offsetWidth,
      height: active.offsetHeight,
    })
  }, [])

  useEffect(() => {
    measure()
    const list = listRef.current
    if (!list || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(list)
    return () => ro.disconnect()
  }, [activeValue, items, measure])

  return (
    <RadixTabs.Root
      value={controlledValue}
      defaultValue={controlledValue === undefined ? (defaultValue ?? items[0]?.value) : undefined}
      onValueChange={(next) => {
        if (controlledValue === undefined) setUncontrolledValue(next)
        onValueChange?.(next)
      }}
    >
      <RadixTabs.List
        ref={listRef}
        data-has-indicator={indicator ? 'true' : undefined}
        className="ui-tabs-list"
      >
        {indicator && (
          <span
            aria-hidden="true"
            className="ui-tabs-indicator"
            style={{
              left: 0,
              top: indicator.top,
              width: indicator.width,
              height: indicator.height,
              transform: `translateX(${indicator.left}px)`,
            }}
          />
        )}
        {items.map((item) => (
          <RadixTabs.Trigger
            key={item.value}
            value={item.value}
            className={clsx('ui-tab px-3 py-1.5 text-sm')}
          >
            {item.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {items.map((item) => (
        <RadixTabs.Content key={item.value} value={item.value} className="pt-4">
          {item.content}
        </RadixTabs.Content>
      ))}
    </RadixTabs.Root>
  )
}
