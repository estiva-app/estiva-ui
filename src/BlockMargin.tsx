import { useLayoutEffect, useState, type ReactNode } from 'react'
// @estiva-escape(no-hand-rolled-behaviour): not a popup: a layer beside the editor's own DOM, which ProseMirror keeps as its own, so the items cannot be its children
import { createPortal } from 'react-dom'
import type { Editor } from '@tiptap/core'

/** One thing in a block's margin: what to draw, beside which block. */
export interface BlockMarginItem {
  key: string
  /** The §13.3 id of the block it stands beside. Not drawn while no block carries it. */
  blockId: string
  node: ReactNode
}

export interface BlockMarginProps {
  /** The document editor whose blocks the items stand beside. */
  editor: Editor | null
  items: readonly BlockMarginItem[]
}

type Spot = { key: string; top: number; left: number; node: ReactNode }

/**
 * Things standing in a page's right margin, each level with its block's first line, 8px past the block's right edge.
 * The editor draws its blocks and keeps their DOM as its own, so the items stand in a layer beside the editor, never
 * inside a block; the layer scrolls with the page, and is measured again when the text changes or the editor resizes.
 */
export function BlockMargin({ editor, items }: BlockMarginProps) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  const [spots, setSpots] = useState<Spot[]>([])
  // The layer, once per editor; the items are placed in it as they change.
  useLayoutEffect(() => {
    const dom = editor && !editor.isDestroyed ? editor.view.dom : null
    const holder = dom?.parentElement
    if (!dom || !holder) return
    const layer = document.createElement('div')
    layer.className = 'absolute z-[1] h-0 w-0'
    holder.insertBefore(layer, dom)
    setHost(layer)
    return () => {
      layer.remove()
      setHost(null)
    }
  }, [editor])
  useLayoutEffect(() => {
    const dom = editor && !editor.isDestroyed ? editor.view.dom : null
    if (!dom || !host) return
    const layer = host
    const measure = () => {
      const at = layer.getBoundingClientRect()
      setSpots(
        items.flatMap((item) => {
          const block = dom.querySelector<HTMLElement>(`[data-block-id="${CSS.escape(item.blockId)}"]`)
          if (!block) return []
          const r = block.getBoundingClientRect()
          // A 24px control's middle on the first line's middle.
          return [{ key: item.key, top: r.top - at.top - 2, left: r.right - at.left + 8, node: item.node }]
        }),
      )
    }
    measure()
    let frame = 0
    const soon = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    // None in jsdom: there the items are placed on each change only.
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(soon)
    sizes?.observe(dom)
    // Every change of the text, also one the editor makes without an update (a save of someone else's read in).
    const changed = ({ transaction }: { transaction: { docChanged: boolean } }) => {
      if (transaction.docChanged) soon()
    }
    editor!.on('transaction', changed)
    return () => {
      sizes?.disconnect()
      editor!.off('transaction', changed)
      cancelAnimationFrame(frame)
    }
  }, [editor, host, items])
  if (!host) return null
  // @estiva-escape(no-hand-rolled-behaviour): the layer beside the editor (above)
  const layer = createPortal(
    <>
      {spots.map((s) => (
        // @estiva-escape(no-inline-style): a measured position: where the editor drew the block, known only at run time
        <span key={s.key} className="absolute flex" style={{ top: s.top, left: s.left }}>
          {s.node}
        </span>
      ))}
    </>,
    host,
  )
  // In a fragment, so a reader of the source (the registry's second parser) sees a component.
  return <>{layer}</>
}
