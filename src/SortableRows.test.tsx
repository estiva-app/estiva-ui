// @vitest-environment jsdom
/**
 * The page's claims: a row dragged to a new place is moved there, named by
 * the rows around it; one line shows where it lands, and none where a drop
 * would move nothing; anything not dragged from this list — a file from the
 * desktop, a row of another list — lands nowhere; a list that can't change,
 * and a row that can't move now, do not drag.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, createEvent, fireEvent, render } from '@testing-library/react'
import { SortableRows, type SortableRowsProps } from './SortableRows'

afterEach(cleanup)

const ITEMS = ['a', 'b', 'c']
const ROW = 32

/** The browser's DataTransfer, as much of it as a drag in this list touches. */
function transfer(types: string[] = []) {
  const data = new Map<string, string>()
  return {
    types,
    effectAllowed: 'all',
    dropEffect: 'none',
    setData(type: string, value: string) {
      data.set(type, value)
      types.push(type)
    },
    getData: (type: string) => data.get(type) ?? '',
    setDragImage: () => {},
  }
}

function list(props: Partial<SortableRowsProps<string>> = {}) {
  const onMove = vi.fn()
  const view = render(
    <SortableRows items={ITEMS} keyOf={(x) => x} renderRow={(x) => <span>Item {x}</span>} onMove={onMove} end={<span>Last place</span>} {...props} />,
  )
  const rows = [...view.container.querySelectorAll<HTMLElement>('[data-sortable-index]')]
  // Each row 32px tall, one under the other, so the pointer's height says which half of which row it is over.
  rows.forEach((row, index) => {
    row.getBoundingClientRect = () => ({ top: index * ROW, height: ROW, bottom: (index + 1) * ROW, left: 0, right: 200, width: 200, x: 0, y: index * ROW, toJSON: () => ({}) })
  })
  const end = view.container.querySelector<HTMLElement>('[data-sortable-end]')!
  const lines = () => view.container.querySelectorAll('[data-drop-line]').length
  return { onMove, rows, end, lines, container: view.container }
}

/** A drag event at a height on the page; jsdom has no DragEvent, so the height is set on the plain one. */
function at(kind: 'dragOver' | 'drop', target: Element, clientY: number, dataTransfer: object) {
  const event = createEvent[kind](target, { dataTransfer })
  Object.defineProperty(event, 'clientY', { value: clientY })
  fireEvent(target, event)
  return event
}

describe('SortableRows', () => {
  it('moves the third row above the first, showing one line on the way', () => {
    const { onMove, rows, lines } = list()
    const drag = transfer()
    fireEvent.dragStart(rows[2]!, { dataTransfer: drag })
    at('dragOver', rows[0]!, 4, drag)
    expect(lines()).toBe(1)
    at('drop', rows[0]!, 4, drag)
    expect(onMove).toHaveBeenCalledWith('c', { after: null, before: 'a' })
    expect(lines()).toBe(0)
  })

  it('moves the first row last when dropped on the last place below the rows', () => {
    const { onMove, rows, end } = list()
    const drag = transfer()
    fireEvent.dragStart(rows[0]!, { dataTransfer: drag })
    at('dragOver', end, 3 * ROW + 10, drag)
    at('drop', end, 3 * ROW + 10, drag)
    expect(onMove).toHaveBeenCalledWith('a', { after: 'c', before: null })
  })

  it('shows no line and moves nothing where the row already is, above or below itself', () => {
    const { onMove, rows, lines } = list()
    const drag = transfer()
    fireEvent.dragStart(rows[1]!, { dataTransfer: drag })
    // The lower half of the first row: just above the dragged one.
    at('dragOver', rows[0]!, ROW - 4, drag)
    expect(lines()).toBe(0)
    // The upper half of the third row: just below it.
    at('dragOver', rows[2]!, 2 * ROW + 4, drag)
    expect(lines()).toBe(0)
    at('drop', rows[2]!, 2 * ROW + 4, drag)
    expect(onMove).not.toHaveBeenCalled()
  })

  it('lets nothing from outside land: a file from the desktop is not taken, and moves nothing', () => {
    const { onMove, rows, lines } = list()
    const file = transfer(['Files'])
    const over = at('dragOver', rows[0]!, 4, file)
    expect(over.defaultPrevented).toBe(false)
    at('drop', rows[0]!, 4, file)
    expect(lines()).toBe(0)
    expect(onMove).not.toHaveBeenCalled()
  })

  it("does not take a row of another list", () => {
    const one = list()
    const two = list()
    const drag = transfer()
    fireEvent.dragStart(one.rows[2]!, { dataTransfer: drag })
    const over = at('dragOver', two.rows[0]!, 4, drag)
    expect(over.defaultPrevented).toBe(false)
    at('drop', two.rows[0]!, 4, drag)
    expect(two.onMove).not.toHaveBeenCalled()
  })

  it('carries only its own lowercase type, so a row dropped into a text box types nothing', () => {
    const { rows } = list()
    const drag = transfer()
    fireEvent.dragStart(rows[0]!, { dataTransfer: drag })
    expect(drag.types).toHaveLength(1)
    expect(drag.types[0]).toMatch(/^application\/x-estiva-row-[a-z0-9]+$/)
    expect(drag.getData('text/plain')).toBe('')
  })

  it('tells the row it is being carried, until the drag ends', () => {
    const { rows, container } = list({ renderRow: (x, { dragging }) => <span>{dragging ? `Carried ${x}` : `Item ${x}`}</span> })
    fireEvent.dragStart(rows[1]!, { dataTransfer: transfer() })
    expect(container.textContent).toContain('Carried b')
    fireEvent.dragEnd(rows[1]!)
    expect(container.textContent).not.toContain('Carried')
  })

  it('takes the line away when the pointer leaves the list', () => {
    const { rows, lines, container } = list()
    const drag = transfer()
    fireEvent.dragStart(rows[2]!, { dataTransfer: drag })
    at('dragOver', rows[0]!, 4, drag)
    expect(lines()).toBe(1)
    fireEvent.dragLeave(container.querySelector('[data-sortable-rows]')!, { relatedTarget: document.body })
    expect(lines()).toBe(0)
  })

  it('does not drag when the list cannot change, nor a row that cannot move now', () => {
    expect(list({ enabled: false }).rows.map((row) => row.draggable)).toEqual([false, false, false])
    cleanup()
    expect(list({ canDrag: (x) => x !== 'b' }).rows.map((row) => row.draggable)).toEqual([true, false, true])
  })
})
