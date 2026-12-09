// @vitest-environment jsdom
/**
 * What BlockMargin's page says: an item stands beside its block, is not drawn while no block carries its id, and is
 * placed again when the text changes, also when the editor changes it without an update (text read in from a save).
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { BlockId } from './BlockNodes'
import { BlockMargin, type BlockMarginItem } from './BlockMargin'

beforeAll(() => {
  // jsdom measures nothing, and ProseMirror asks it to on every change.
  const empty = () => ({ top: 0, left: 0, bottom: 0, right: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect
  const rects = () => ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} }) as unknown as DOMRectList
  for (const proto of [Element.prototype, Range.prototype] as { getClientRects?: unknown; getBoundingClientRect?: unknown }[]) {
    proto.getClientRects = rects
    proto.getBoundingClientRect = empty
  }
})

let editor: Editor | undefined
afterEach(() => {
  cleanup()
  editor?.destroy()
  editor = undefined
})

const paragraph = (blockId: string, text: string) => ({ type: 'paragraph', attrs: { blockId }, content: [{ type: 'text', text }] })
const TEXT = [paragraph('b1', 'Item one'), paragraph('b2', 'Item two')]

function open() {
  const holder = document.createElement('div')
  document.body.append(holder)
  editor = new Editor({ element: holder, extensions: [StarterKit, BlockId], content: { type: 'doc', content: TEXT } })
  return editor
}

const items: BlockMarginItem[] = [
  { key: 'a', blockId: 'b1', node: <button type="button">Label one</button> },
  { key: 'b', blockId: 'gone', node: <button type="button">Label two</button> },
]

describe('BlockMargin', () => {
  it('draws an item beside its block, and none for a block the text does not hold', () => {
    render(<BlockMargin editor={open()} items={items} />)
    expect(screen.getByRole('button', { name: 'Label one' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Label two' })).toBeNull()
  })

  it('takes an item away when its block leaves the text without an update, and draws it again when it is back', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
    try {
      const e = open()
      render(<BlockMargin editor={e} items={items} />)
      // As a save read in from someone else: the editor sets it with no update.
      act(() => {
        e.commands.setContent({ type: 'doc', content: TEXT.slice(1) }, { emitUpdate: false })
        vi.advanceTimersToNextFrame()
      })
      expect(screen.queryByRole('button', { name: 'Label one' })).toBeNull()
      act(() => {
        e.commands.setContent({ type: 'doc', content: TEXT }, { emitUpdate: false })
        vi.advanceTimersToNextFrame()
      })
      expect(screen.getByRole('button', { name: 'Label one' })).toBeTruthy()
    } finally {
      vi.useRealTimers()
    }
  })
})
