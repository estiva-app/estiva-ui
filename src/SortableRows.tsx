import { useId, useState, type DragEvent, type ReactNode } from 'react'
import { cn } from './cn'

/** Where a dragged row is put: after the row before that place (`null`: first), before the row after it (`null`: last). */
export interface SortablePlace {
  after: string | null
  before: string | null
}

/** The space between SortableRows' rows, px: 0 for rows that touch, 12 for cards. */
export type SortableGap = 0 | 4 | 8 | 12 | 16

/** The list's gap, and the 2px line's edge set half the gap and 1px out from the row, so it sits in the gap's middle. */
const GAPS: Record<SortableGap, { list: string; top: string; bottom: string }> = {
  0: { list: 'gap-0', top: '-top-px', bottom: '-bottom-px' },
  4: { list: 'gap-1', top: '-top-[3px]', bottom: '-bottom-[3px]' },
  8: { list: 'gap-2', top: '-top-[5px]', bottom: '-bottom-[5px]' },
  12: { list: 'gap-3', top: '-top-[7px]', bottom: '-bottom-[7px]' },
  16: { list: 'gap-4', top: '-top-[9px]', bottom: '-bottom-[9px]' },
}

export interface SortableRowsProps<T> {
  items: readonly T[]
  /** A stable key for each item; `onMove` names rows by it. */
  keyOf: (item: T) => string
  /** The row as the app draws it. `dragging` is true while this row is the one being dragged (the part already fades it). */
  renderRow: (item: T, state: { index: number; dragging: boolean }) => ReactNode
  /** A row was dropped at a new place. Never called for a drop where the row already is. The app writes the move. */
  onMove: (key: string, place: SortablePlace) => void
  /** Off: no row drags — a list the reader can't change. On by default. */
  enabled?: boolean
  /** A row that can't move right now (one being saved): it does not drag, and a link inside it still drags as a link. */
  canDrag?: (item: T) => boolean
  /** The space between rows, px: none for rows that touch, 12 for cards. The drop line is drawn in the middle of it. */
  gap?: SortableGap
  /** A last row that is not dragged and takes a drop below the rows: the items in no group, say. */
  end?: ReactNode
  /** `ul` for a list of `li` rows; `div` otherwise. */
  as?: 'ul' | 'div'
  className?: string
  'aria-label'?: string
}

/**
 * Rows dragged into a new order (ISSU-8). One accent line in the gap shows
 * where the row lands, in the editor's drop colour, without pushing the rows
 * apart; the dragged row fades; where a drop would move nothing there is no
 * line and nothing happens. Only this list's own rows land here: a file from
 * the desktop, a link or text dragged from elsewhere does nothing, and a row
 * dropped into a message box is no text. The row's look stays the app's —
 * a grip, a card dragged whole; the part owns the drag, not the row. Each app
 * writes the move itself in `onMove`.
 *
 * Over a row, the half the pointer is in says above or below it; in a gap
 * or below the rows, the first row whose middle is lower, else last.
 */
export function SortableRows<T>({
  items,
  keyOf,
  renderRow,
  onMove,
  enabled = true,
  canDrag,
  gap = 0,
  end,
  as = 'div',
  className,
  'aria-label': ariaLabel,
}: SortableRowsProps<T>) {
  // Its own drag type, one per list: a row of another list, or anything else, is no row of this one.
  // Lowercase: the browser lists a drag's types lowercased, and a server-rendered id has capitals.
  const type = `application/x-estiva-row-${useId().replace(/[^a-z0-9]/gi, '').toLowerCase()}`
  const [dragging, setDragging] = useState<string | null>(null)
  const [dropAt, setDropAt] = useState<number | null>(null)

  const keys = items.map(keyOf)
  const from = dragging === null ? -1 : keys.indexOf(dragging)
  // A place a drop would move it to: not where it is now, above or below itself.
  const lands = (to: number | null): to is number => from >= 0 && to !== null && to !== from && to !== from + 1

  const stop = () => {
    setDragging(null)
    setDropAt(null)
  }
  const over = (event: DragEvent<HTMLElement>) => {
    if (from < 0 || !event.dataTransfer.types.includes(type)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    const middle = (row: Element) => {
      const box = row.getBoundingClientRect()
      return box.top + box.height / 2
    }
    // In the lower half of a row; a row not laid out (no height) counts as its upper half.
    const lowerHalf = (row: Element) => row.getBoundingClientRect().height > 0 && event.clientY >= middle(row)
    const rows = [...event.currentTarget.querySelectorAll(':scope > [data-sortable-index]')]
    const on = (event.target as Element).closest?.('[data-sortable-index]')
    const next = rows.find((row) => event.clientY < middle(row))
    setDropAt(
      on && rows.includes(on)
        ? Number(on.getAttribute('data-sortable-index')) + (lowerHalf(on) ? 1 : 0)
        : next
          ? Number(next.getAttribute('data-sortable-index'))
          : keys.length,
    )
  }
  const drop = (event: DragEvent<HTMLElement>) => {
    if (from < 0 || !event.dataTransfer.types.includes(type)) return
    event.preventDefault()
    const to = dropAt
    const key = keys[from]!
    stop()
    if (lands(to)) onMove(key, { after: to === 0 ? null : keys[to - 1]!, before: keys[to] ?? null })
  }

  const List = as
  const Row = as === 'ul' ? 'li' : 'div'
  // 2px, centred in the gap: above a row, or below the last one.
  const line = (below: boolean) => (
    <span aria-hidden data-drop-line className={cn('pointer-events-none absolute inset-x-0 h-0.5 rounded-full bg-accent-primary', below ? GAPS[gap].bottom : GAPS[gap].top)} />
  )

  return (
    <List
      className={cn('flex flex-col', GAPS[gap].list, className)}
      aria-label={ariaLabel}
      onDragOver={over}
      onDrop={drop}
      // Out of the list, no line: a drop there moves nothing.
      onDragLeave={(event: DragEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropAt(null)
      }}
      data-sortable-rows
    >
      {items.map((item, index) => {
        const key = keys[index]!
        const draggable = enabled && (canDrag ? canDrag(item) : true)
        return (
          <Row
            key={key}
            data-sortable-index={index}
            className={cn('relative', dragging === key && 'opacity-50')}
            draggable={draggable}
            onDragStart={(event: DragEvent<HTMLElement>) => {
              // A row that can't move: a link inside it drags as a link, and moves nothing here.
              if (!draggable) return
              event.dataTransfer.effectAllowed = 'move'
              event.dataTransfer.setData(type, key)
              // The whole row, held where the pointer took it — not a link inside it it started on.
              const box = event.currentTarget.getBoundingClientRect()
              event.dataTransfer.setDragImage?.(event.currentTarget, Math.max(0, event.clientX - box.left), Math.max(0, event.clientY - box.top))
              setDragging(key)
            }}
            onDragEnd={stop}
          >
            {lands(dropAt) && dropAt === index && line(false)}
            {renderRow(item, { index, dragging: dragging === key })}
            {lands(dropAt) && dropAt === keys.length && index === keys.length - 1 && line(true)}
          </Row>
        )
      })}
      {end !== undefined && <Row data-sortable-end>{end}</Row>}
    </List>
  )
}
