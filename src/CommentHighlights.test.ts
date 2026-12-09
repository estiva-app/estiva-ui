// @vitest-environment jsdom
/**
 * Where a comment on a selection is anchored (§13.6), and where an anchor is
 * found again: what `anchorOfSelection` hands the app to write on the
 * comment, and what `commentPlace` says when the page has changed since.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { BlockId, ReferenceNode } from './BlockNodes'
import { CommentHighlights, PassageMarks, anchorOfSelection, commentPlace, setPassageMarks } from './CommentHighlights'

let editor: Editor | undefined

afterEach(() => {
  editor?.destroy()
  editor = undefined
})

const paragraph = (blockId: string, text: string) => ({ type: 'paragraph', attrs: { blockId }, content: [{ type: 'text', text }] })

/** Two paragraphs: "alpha beta gamma" (text at 1–17) and "delta epsilon" (text at 19–32). */
function open(content: object[] = [paragraph('p1', 'alpha beta gamma'), paragraph('p2', 'delta epsilon')]) {
  editor = new Editor({ extensions: [StarterKit, BlockId, CommentHighlights, PassageMarks], content: { type: 'doc', content } })
  return editor
}

describe('anchorOfSelection', () => {
  it('quotes the first word of a paragraph, not the whole paragraph', () => {
    const e = open()
    e.commands.setTextSelection({ from: 1, to: 6 })
    expect(anchorOfSelection(e)).toEqual({ blocks: ['p1'], quote: { start: 'alpha' } })
  })

  it('quotes the last word of a paragraph, not the whole paragraph', () => {
    const e = open()
    e.commands.setTextSelection({ from: 12, to: 17 })
    expect(anchorOfSelection(e)).toEqual({ blocks: ['p1'], quote: { start: 'gamma' } })
  })

  it('anchors a selection of a whole paragraph to the block, with no words', () => {
    const e = open()
    e.commands.setTextSelection({ from: 1, to: 17 })
    expect(anchorOfSelection(e)).toEqual({ blocks: ['p1'] })
  })

  it('quotes where a selection across blocks starts and where it ends', () => {
    const e = open()
    e.commands.setTextSelection({ from: 7, to: 24 })
    expect(anchorOfSelection(e)).toEqual({ blocks: ['p1', 'p2'], quote: { start: 'beta gamma', end: 'delta' } })
  })

  it('anchors nothing when only the edge between two blocks is selected', () => {
    const e = open()
    e.commands.setTextSelection({ from: 17, to: 19 })
    expect(anchorOfSelection(e)).toBeNull()
  })

  it('anchors two lines of a quote to the quote', () => {
    const e = open([
      { type: 'blockquote', attrs: { blockId: 'q1' }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'one line' }] }, { type: 'paragraph', content: [{ type: 'text', text: 'two line' }] }] },
    ])
    // The quote opens at 0, its first line's text at 2–10, the second's at 12–20.
    e.commands.setTextSelection({ from: 6, to: 15 })
    // The quote's lines are joined with '\n', as the protocol reads the quote's text.
    expect(anchorOfSelection(e)).toEqual({ blocks: ['q1'], quote: { start: 'line\ntwo' } })
  })

  it('quotes a line break inside a paragraph as a new line', () => {
    const e = open([{ type: 'paragraph', attrs: { blockId: 'p1' }, content: [{ type: 'text', text: 'A line' }, { type: 'hardBreak' }, { type: 'text', text: 'broken here' }] }])
    // "A line" at 1–7, the break at 7, "broken here" at 8–19.
    e.commands.setTextSelection({ from: 3, to: 14 })
    expect(anchorOfSelection(e)).toEqual({ blocks: ['p1'], quote: { start: 'line\nbroken' } })
  })

  it('anchors nothing when only the edge between two lines of a quote, or a line break, is selected', () => {
    const e = open([
      { type: 'blockquote', attrs: { blockId: 'q1' }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'one line' }] }, { type: 'paragraph', content: [{ type: 'text', text: 'two line' }] }] },
      { type: 'paragraph', attrs: { blockId: 'p1' }, content: [{ type: 'text', text: 'A line' }, { type: 'hardBreak' }, { type: 'text', text: 'broken here' }] },
    ])
    // The quote's first line ends at 10, its second starts at 12; the paragraph opens at 22, its break at 29.
    e.commands.setTextSelection({ from: 10, to: 12 })
    expect(anchorOfSelection(e)).toBeNull()
    e.commands.setTextSelection({ from: 29, to: 30 })
    expect(anchorOfSelection(e)).toBeNull()
  })

  it('quotes a list item as its own words, its nested items as the items after it', () => {
    const item = (blockId: string, text: string, nested?: object) => ({
      type: 'listItem',
      attrs: { blockId },
      content: [{ type: 'paragraph', content: [{ type: 'text', text }] }, ...(nested ? [nested] : [])],
    })
    const e = open([{ type: 'bulletList', attrs: { blockId: 'l1' }, content: [item('a', 'alpha', { type: 'bulletList', content: [item('b', 'beta')] }), item('c', 'gamma')] }])
    // "alpha" at 3–8; the nested list's item "beta" at 12–16.
    e.commands.setTextSelection({ from: 3, to: 8 })
    expect(anchorOfSelection(e)).toEqual({ blocks: ['a'] })
    // The list's text on the wire is "alpha\nbeta\ngamma": the nested item sits between its parent and the next.
    expect(commentPlace(e, { id: 'c', blocks: ['l1'], quote: { start: 'alpha\nbeta' } })).toEqual({ state: 'resolved', from: 3, to: 16, words: true })
  })

  it('quotes a URL chip as its URL, as on the wire', () => {
    const content = [
      { type: 'paragraph', attrs: { blockId: 'p1' }, content: [{ type: 'text', text: 'see ' }, { type: 'reference', attrs: { uri: '', href: 'https://ship.estiva.app/x' } }, { type: 'text', text: ' ok' }] },
    ]
    const e = (editor = new Editor({ extensions: [StarterKit, BlockId, ReferenceNode, CommentHighlights], content: { type: 'doc', content } }))
    expect(commentPlace(e, { id: 'c', blocks: ['p1'], quote: { start: 'see https://ship' } })).toMatchObject({ state: 'resolved', from: 1 })
  })

  it('keeps the words around a quote only when the quoted words repeat', () => {
    const e = open([paragraph('p1', 'see it, then see it again')])
    e.commands.setTextSelection({ from: 14, to: 20 })
    expect(anchorOfSelection(e)).toEqual({ blocks: ['p1'], quote: { start: 'see it', prefix: 'see it, then ', suffix: ' again' } })
  })
})

describe('commentPlace', () => {
  it('finds quoted words on the words', () => {
    const e = open()
    expect(commentPlace(e, { id: 'c', blocks: ['p1'], quote: { start: 'beta' } })).toEqual({ state: 'resolved', from: 7, to: 11, words: true })
  })

  it('draws a comment with no words on its whole blocks', () => {
    const e = open()
    expect(commentPlace(e, { id: 'c', blocks: ['p1', 'p2'] })).toEqual({ state: 'resolved', from: 0, to: 33, words: false })
  })

  it('says reworded when the blocks are there and the words are not', () => {
    const e = open()
    expect(commentPlace(e, { id: 'c', blocks: ['p1'], quote: { start: 'omega' } })).toEqual({ state: 'reworded', from: 0, to: 18 })
  })

  it('finds words across two lines of a quote, as the protocol writes them', () => {
    const e = open([
      { type: 'blockquote', attrs: { blockId: 'q1' }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'one line' }] }, { type: 'paragraph', content: [{ type: 'text', text: 'two line' }] }] },
    ])
    expect(commentPlace(e, { id: 'c', blocks: ['q1'], quote: { start: 'line\ntwo' } })).toEqual({ state: 'resolved', from: 6, to: 15, words: true })
  })

  it('finds words across a line break, as the protocol writes them', () => {
    const e = open([{ type: 'paragraph', attrs: { blockId: 'p1' }, content: [{ type: 'text', text: 'A line' }, { type: 'hardBreak' }, { type: 'text', text: 'broken here' }] }])
    expect(commentPlace(e, { id: 'c', blocks: ['p1'], quote: { start: 'line\nbroken' } })).toEqual({ state: 'resolved', from: 3, to: 14, words: true })
  })

  it('says detached when none of the blocks is left', () => {
    const e = open()
    expect(commentPlace(e, { id: 'c', blocks: ['gone'], quote: { start: 'alpha' } })).toEqual({ state: 'detached' })
  })

  it('picks the repeated words whose context matches', () => {
    const e = open([paragraph('p1', 'see it, then see it again')])
    expect(commentPlace(e, { id: 'c', blocks: ['p1'], quote: { start: 'see it', suffix: ' again' } })).toEqual({ state: 'resolved', from: 14, to: 20, words: true })
  })
})

describe('setPassageMarks', () => {
  const marked = (e: Editor, id: string) => [...e.view.dom.querySelectorAll(`[data-passage-mark~="${id}"]`)].map((n) => n.textContent)

  it('keeps both marks on a block two of them share, each still found by its id', () => {
    const e = open()
    setPassageMarks(e, [
      { id: 'one', blocks: ['p2'], tone: 'info' },
      { id: 'two', blocks: ['p2'], quote: { start: 'epsilon' }, tone: 'error' },
    ])
    expect(marked(e, 'one')).toEqual(['delta epsilon'])
    expect(marked(e, 'two')).toEqual(['delta epsilon'])
  })

  it('draws a mark beside the blocks of its words, and keeps it when the words were reworded', () => {
    const e = open()
    setPassageMarks(e, [{ id: 'm', blocks: ['p1'], quote: { start: 'beta' }, tone: 'info' }])
    expect(marked(e, 'm')).toEqual(['alpha beta gamma'])
    e.commands.setContent({ type: 'doc', content: [paragraph('p1', 'alpha gamma'), paragraph('p2', 'delta epsilon')] })
    expect(marked(e, 'm')).toEqual(['alpha gamma'])
  })

  it('draws a mark the reader has not opened as a dotted line under its words, not washed, until it is drawn in full', () => {
    const e = open()
    const dotted = () => [...e.view.dom.querySelectorAll('.decoration-dotted')].map((n) => n.textContent)
    const washed = () => [...e.view.dom.querySelectorAll('span[class]')].filter((n) => !n.classList.contains('decoration-dotted')).map((n) => n.textContent)
    setPassageMarks(e, [{ id: 'm', blocks: ['p1'], quote: { start: 'beta' }, tone: 'info', faint: true }])
    expect(dotted()).toEqual(['beta'])
    expect(washed()).toEqual([])
    setPassageMarks(e, [{ id: 'm', blocks: ['p1'], quote: { start: 'beta' }, tone: 'info' }])
    expect(dotted()).toEqual([])
    expect(washed()).toEqual(['beta'])
  })

  it('draws no mark whose blocks were all cut, and draws it again when they are back', () => {
    const e = open()
    setPassageMarks(e, [{ id: 'm', blocks: ['p1'], tone: 'warning' }])
    e.commands.setContent({ type: 'doc', content: [paragraph('p2', 'delta epsilon')] })
    expect(marked(e, 'm')).toEqual([])
    e.commands.setContent({ type: 'doc', content: [paragraph('p1', 'alpha beta gamma'), paragraph('p2', 'delta epsilon')] })
    expect(marked(e, 'm')).toEqual(['alpha beta gamma'])
  })
})
