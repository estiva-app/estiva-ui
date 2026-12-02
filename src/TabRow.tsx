import type { ReactNode } from 'react'
import { Tabs, type TabDef } from './Tabs'

/**
 * **The tab row of a page**: its tabs at the left, and at the right what acts on the list under them (a search, a
 * button). It sits in a `Panel`'s `above`, between the page's bar and its body, so it stays while the body scrolls.
 *
 * It owns the row's three numbers, so a page cannot drift from another: 20px under the bar, the list 24px under it,
 * 24px in at each side. The row is always a field's height, with a field at its end or without one, so the tabs sit
 * at the same height on every page (review of 2 December: three apps' list pages each laid the row out by hand, and
 * the tabs moved 5px between a page with a search and one without).
 */
export interface TabRowProps<T extends string> {
  tabs: TabDef<T>[]
  active: T
  onChange: (id: T) => void
  /** Names the row for assistive technology: what the tabs choose between ("Items by status"). */
  'aria-label': string
  /**
   * At the row's right end, 12px apart: a `SearchInput` in a box of its width (`w-64`), a `Button`, a small `Tabs`.
   * Several, given together (a fragment), sit 12px apart.
   */
  end?: ReactNode
}

export function TabRow<T extends string>({ tabs, active, onChange, 'aria-label': label, end }: TabRowProps<T>) {
  return (
    <div className="shrink-0 px-6 pt-5 pb-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center">
          {/*
            A field's height, with no field: SearchInput's border, its 8px above and below, and its line of text, so a
            row with no search is exactly as tall as one with it, and the tabs never move. It has no width and sits in
            the tabs' own box, so it adds no gap before them. Nothing shows and nothing is read.
          */}
          <span aria-hidden="true" className="invisible w-0 overflow-hidden border-y border-transparent py-2 text-input-value">
            {'​'}
          </span>
          <Tabs tabs={tabs} active={active} onChange={onChange} aria-label={label} />
        </div>
        {end != null && <div className="ml-auto flex items-center gap-3">{end}</div>}
      </div>
    </div>
  )
}
