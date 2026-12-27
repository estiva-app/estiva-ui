// @vitest-environment jsdom
/**
 * The shared document editor (WBD-3): what its page says it owns — saving when
 * you leave, someone else's save arriving, the text held when the sign-in
 * ends, `[`, `/`, `@`, a link on words, files, and reading. The app's side is
 * played by `@estiva-app/protocol` and `@estiva-app/conversation`, so what is
 * checked is what an app would save and whom it would add.
 */
import { act } from 'react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Editor } from '@tiptap/core'
import { Fragment, Slice } from '@tiptap/pm/model'
import { TextSelection } from '@tiptap/pm/state'
import type { JSONContent } from '@tiptap/react'
import { documentForEditing, encodeNpub, publishableFromEditor, toEditorDocument, type ContentFormat, type EditorDocument } from '@estiva-app/protocol'
import { newlyNamedPeople } from '@estiva-app/conversation'
import type { ReferenceViewProps } from './BlockNodes'
import type { MentionPerson, ReferenceSection } from './ComposerTriggers'
import { DocumentEditor, type DocumentCodec, type DocumentEditorProps, type HeldTyping, type KeptTyping } from './DocumentEditor'

const codec: DocumentCodec = {
  read: (value, format) => toEditorDocument(documentForEditing(value, format as ContentFormat), { links: true }) as JSONContent,
  write: (doc) => publishableFromEditor(doc as EditorDocument),
}

const KEY_ONE = 'b'.repeat(64)
const KEY_TWO = 'c'.repeat(64)
const PEOPLE: MentionPerson[] = [
  { id: 'one', name: 'Person one', pubkey: KEY_ONE },
  { id: 'two', name: 'Person two', pubkey: KEY_TWO },
  { id: 'three', name: 'Person three', pubkey: null },
]
const mentions = { people: () => PEOPLE, uriOf: (person: MentionPerson) => (person.pubkey ? `nostr:${encodeNpub(person.pubkey)}` : null) }
const ITEM_URI = 'nostr:naddr1itemone'
const SECTIONS: ReferenceSection[] = [{ label: 'Group one', items: [{ id: 'item-one', label: 'Item one', snippet: '', uri: ITEM_URI }] }]
const references = { sections: () => SECTIONS, ariaLabel: 'Items', sectionLabel: 'Items' }

/** A block document of paragraphs, each with its id. */
const doc = (...blocks: object[]) => JSON.stringify({ type: 'doc', content: blocks })
const para = (id: string, text: string, marks?: object[]) => ({ type: 'paragraph', id, content: [{ type: 'text', text, ...(marks ? { marks } : {}) }] })

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
  Element.prototype.getClientRects = () => [] as unknown as DOMRectList
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList
  Range.prototype.getBoundingClientRect = () => new DOMRect()
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const editorOf = (): Editor => (document.querySelector('.ProseMirror') as unknown as { editor: Editor }).editor

/** Types at `at`, in the editor, as a person would: focused. Tiptap's `focus` command focuses a frame later, so the view is focused now. */
async function type(text: string, at: number | 'end' = 'end') {
  await act(async () => {
    const editor = editorOf()
    editor.view.focus()
    editor.chain().focus(at).insertContent(text).run()
  })
}

async function press(key: string) {
  await act(async () => {
    const editor = editorOf()
    editor.view.someProp('handleKeyDown', (handle) => handle(editor.view, new KeyboardEvent('keydown', { key })))
  })
}

/** Leaving the editor: its blur, as a click elsewhere gives it. */
async function leave() {
  await act(async () => {
    // The view's own blur: Tiptap's `blur` command waits a frame.
    const { view } = editorOf()
    view.focus()
    view.dom.blur()
    for (let i = 0; i < 5; i++) await Promise.resolve()
  })
}

/** Lets an answer reach the editor: it passes through a few promises on the way. */
async function settle() {
  await act(async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve()
  })
}

const options = () => within(screen.getByRole('listbox')).getAllByRole('option').map((one) => one.textContent?.replace('↩ Enter', ''))

/** What the saved text holds: each block's id and its runs, a run as its text and its marks. */
const saved = (value: string) =>
  (JSON.parse(value) as { content: { id: string; content?: { text?: string; marks?: { type: string; attrs?: Record<string, unknown> }[] }[] }[] }).content.map((block) => ({
    id: block.id,
    runs: (block.content ?? []).map((run) => ({ text: run.text, marks: run.marks ?? [] })),
  }))

function Doc(props: Partial<DocumentEditorProps>) {
  return <DocumentEditor value={doc(para('a1', 'First line'))} format="blocks" codec={codec} label="Document" onCommit={async () => true} {...props} />
}

describe('saving', () => {
  it('saves when you leave, not while typing, and says which saved text the edit started from', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => true)
    const start = doc(para('a1', 'First line'))
    render(<Doc value={start} onCommit={onCommit} />)
    await type(' and more')
    expect(onCommit).not.toHaveBeenCalled()
    await leave()
    expect(onCommit).toHaveBeenCalledTimes(1)
    const [value, format, editedFrom] = onCommit.mock.calls[0]
    expect(saved(value)).toEqual([{ id: 'a1', runs: [{ text: 'First line and more', marks: [] }] }])
    expect(format).toBe('estiva-blocks-1')
    expect(editedFrom).toBe(start)
  })

  it('leaving with nothing changed saves nothing', async () => {
    const onCommit = vi.fn(async () => true)
    render(<Doc onCommit={onCommit} />)
    await act(async () => {
      editorOf().commands.focus()
    })
    await leave()
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('a refused save keeps the text and says so', async () => {
    render(<Doc onCommit={async () => false} />)
    await type(' kept')
    await leave()
    expect(screen.getByText('Could not save. Your text is still here.')).toBeTruthy()
    expect(editorOf().getText()).toBe('First line kept')
  })

  it('a save refused with a sentence says that sentence under the text, keeps the text, and is not taken as saved', async () => {
    const onCommit = vi.fn(async () => 'Server busy. Try again in a moment.')
    render(<Doc onCommit={onCommit} />)
    await type(' kept')
    await leave()
    expect(screen.getByText('Server busy. Try again in a moment. Your text is still here.')).toBeTruthy()
    expect(screen.queryByText('Could not save. Your text is still here.')).toBeNull()
    expect(editorOf().getText()).toBe('First line kept')
  })

  it('closed while its save is out, a refused save is not sent again with the same text', async () => {
    let answer: (ok: boolean) => void = () => {}
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(() => new Promise<boolean>((resolve) => (answer = resolve)))
    const { unmount } = render(<Doc onCommit={onCommit} />)
    await type(' and more')
    await leave()
    expect(onCommit).toHaveBeenCalledTimes(1)
    // The page goes while the relay has not answered: closing asks to save the same text again.
    unmount()
    await act(async () => answer(false))
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('a change made while a save is out is saved next', async () => {
    let answer: (ok: boolean) => void = () => {}
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(() => new Promise<boolean>((resolve) => (answer = resolve)))
    render(<Doc onCommit={onCommit} />)
    await type(' and more')
    await leave()
    await type('!')
    await leave()
    await act(async () => answer(true))
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(2)
    expect(saved(onCommit.mock.calls[1][0])).toEqual([{ id: 'a1', runs: [{ text: 'First line and more!', marks: [] }] }])
  })

  it('Escape leaves, and so saves', async () => {
    const onCommit = vi.fn(async () => true)
    render(<Doc onCommit={onCommit} />)
    await type('!')
    await press('Escape')
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(1)
  })
})

describe("someone else's save", () => {
  it('is loaded while you are not in the editor', async () => {
    const { rerender } = render(<Doc />)
    rerender(<Doc value={doc(para('a1', 'Their line'))} changedBy={{ name: 'Person two' }} />)
    await settle()
    expect(editorOf().getText()).toBe('Their line')
  })

  it('waits while you type, with who saved it, and does not touch your text; Load it takes theirs', async () => {
    const { rerender } = render(<Doc />)
    await type(' mine')
    rerender(<Doc value={doc(para('a1', 'Their line'))} changedBy={{ name: 'Person two' }} />)
    await settle()
    // Who saved it, and what pressing Load it costs.
    expect(screen.getByText(/^Person two saved a newer version\.\s+\(replaces your changes\)$/)).toBeTruthy()
    expect(editorOf().getText()).toBe('First line mine')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Load it' }))
    })
    expect(editorOf().getText()).toBe('Their line')
  })

  it('your own save coming back is not someone else’s', async () => {
    let value = doc(para('a1', 'First line'))
    const onCommit = vi.fn(async (next: string) => {
      value = next
      return true
    })
    const { rerender } = render(<Doc value={value} onCommit={onCommit} changedBy={{ name: 'Person two' }} />)
    await type(' one')
    await leave()
    await act(async () => {
      editorOf().commands.focus('end')
    })
    rerender(<Doc value={value} onCommit={onCommit} changedBy={{ name: 'Person two' }} />)
    await settle()
    expect(screen.queryByText('Person two saved a newer version.')).toBeNull()
  })

  it('with merges, waits with no line: leaving saves yours to be merged onto it', async () => {
    const onCommit = vi.fn(async () => true)
    const { rerender } = render(<Doc merges onCommit={onCommit} />)
    await type(' mine')
    rerender(<Doc merges onCommit={onCommit} value={doc(para('a1', 'Their line'))} changedBy={{ name: 'Person two' }} />)
    await settle()
    expect(screen.queryByText(/saved a newer version/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Load it' })).toBeNull()
    expect(editorOf().getText()).toBe('First line mine')
    await leave()
    expect(onCommit).toHaveBeenCalledTimes(1)
  })
})

describe('a block you both changed', () => {
  // You and they started from the same text; they saved first.
  const START = doc(para('b1', 'One as written.'), para('b2', 'Two as written.'), para('b3', 'Three as written.'))
  const THEIRS = doc(para('b1', 'One as written.'), para('b2', 'Two: their words.'), para('b3', 'Three: theirs too.'))
  const MINE = doc(para('b1', 'One: my words.'), para('b2', 'Two: my words.'), para('b3', 'Three as written.'))
  // The app's merge as far as it goes: your first block in, their third, and their words in the second, which asks.
  const HELD = doc(para('b1', 'One: my words.'), para('b2', 'Two: their words.'), para('b3', 'Three: theirs too.'))
  const asks = (extra: object = {}) => ({ value: HELD, theirs: THEIRS, mine: MINE, blocks: ['b2'], ...extra })

  /** You change the first two blocks and leave; the save asks. */
  async function saveThatAsks(onCommit: DocumentEditorProps['onCommit'], props: Partial<DocumentEditorProps> = {}) {
    const view = render(<Doc value={START} onCommit={onCommit} {...props} />)
    await act(async () => {
      const editor = editorOf()
      editor.commands.setContent(codec.read(MINE, 'blocks'))
    })
    await leave()
    await settle()
    return view
  }
  const textNow = () => editorOf().getText({ blockSeparator: '|' })
  const yourVersion = () => document.querySelector('[data-your-version]') as HTMLElement | null

  it('holds their words in that block and yours beside it, keeps your other changes, and saves nothing until you choose', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => asks())
    await saveThatAsks(onCommit)
    expect(textNow()).toBe('One: my words.|Two: their words.|Three: theirs too.')
    expect(within(yourVersion()!).getByText('Your version')).toBeTruthy()
    expect(within(yourVersion()!).getByText('Two: my words.')).toBeTruthy()
    expect(document.querySelector('[data-asked-block="b2"]')?.textContent).toContain('Two: their words.')
    // Typing more and leaving again sends nothing while the block asks.
    await type(' More.')
    await leave()
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('Use mine puts yours in its place and saves after their text', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>().mockResolvedValueOnce(asks()).mockResolvedValue(true)
    await saveThatAsks(onCommit)
    await act(async () => {
      fireEvent.click(within(yourVersion()!).getByRole('button', { name: 'Use mine' }))
    })
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(2)
    const [value, , editedFrom] = onCommit.mock.calls[1]
    expect(saved(value).map((b) => `${b.id}:${b.runs[0].text}`)).toEqual(['b1:One: my words.', 'b2:Two: my words.', 'b3:Three: theirs too.'])
    expect(editedFrom).toBe(THEIRS)
    expect(yourVersion()).toBeNull()
  })

  it('Dismiss keeps theirs in that block and saves the rest of yours', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>().mockResolvedValueOnce(asks()).mockResolvedValue(true)
    await saveThatAsks(onCommit)
    await act(async () => {
      fireEvent.click(within(yourVersion()!).getByRole('button', { name: 'Dismiss' }))
    })
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(2)
    expect(saved(onCommit.mock.calls[1][0]).map((b) => `${b.id}:${b.runs[0].text}`)).toEqual(['b1:One: my words.', 'b2:Two: their words.', 'b3:Three: theirs too.'])
    expect(document.querySelector('[data-asked-block]')).toBeNull()
  })

  /** You leave with MINE; while that save is out you type `typedSince`; then it asks. */
  async function typedWhileItIsOut(typedSince: ReturnType<typeof doc>) {
    let answer: (asked: ReturnType<typeof asks>) => void = () => {}
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(() => new Promise((resolve) => (answer = resolve)))
    render(<Doc value={START} onCommit={onCommit} />)
    await act(async () => {
      editorOf().commands.setContent(codec.read(MINE, 'blocks'))
    })
    await leave()
    await act(async () => {
      editorOf().commands.setContent(codec.read(typedSince, 'blocks'))
    })
    await act(async () => answer(asks()))
    await settle()
    return onCommit
  }
  const yourVersions = () => [...document.querySelectorAll('[data-your-version]')].map((card) => card.textContent)

  it('what you typed while the save was out stays: in the merge, and as your version of the block that asks', async () => {
    const onCommit = await typedWhileItIsOut(
      doc(para('b1', 'One: my words, and more.'), para('b2', 'Two: my words, and more.'), para('b3', 'Three as written.'), para('b4', 'Four, new.')),
    )
    expect(textNow()).toBe('One: my words, and more.|Two: their words.|Three: theirs too.|Four, new.')
    expect(yourVersions().length).toBeGreaterThan(0)
    expect(yourVersions().every((words) => words?.includes('Two: my words, and more.'))).toBe(true)
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('a block they changed that you typed in while the save was out asks too', async () => {
    await typedWhileItIsOut(doc(para('b1', 'One: my words.'), para('b2', 'Two: my words.'), para('b3', 'Three: typed while out.')))
    expect(textNow()).toBe('One: my words.|Two: their words.|Three: theirs too.')
    expect(document.querySelector('[data-asked-block="b3"]')).not.toBeNull()
    expect(yourVersions().some((words) => words?.includes('Three: typed while out.'))).toBe(true)
  })

  it('Copy puts your version on the clipboard and keeps it there to choose', async () => {
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => asks())
    await saveThatAsks(onCommit)
    await act(async () => {
      fireEvent.click(within(yourVersion()!).getByRole('button', { name: 'Copy' }))
    })
    expect(writeText).toHaveBeenCalledWith('Two: my words.')
    expect(within(yourVersion()!).getByRole('button', { name: 'Copied' })).toBeTruthy()
    expect(onCommit).toHaveBeenCalledTimes(1)
    Reflect.deleteProperty(navigator, 'clipboard')
  })

  it('Load it while a block asks takes theirs whole, and nothing asks after it', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => asks())
    const { rerender } = await saveThatAsks(onCommit)
    rerender(<Doc value={doc(para('b1', 'Newest.'))} onCommit={onCommit} changedBy={{ name: 'Person two' }} />)
    await settle()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Load it' }))
    })
    await settle()
    expect(textNow()).toBe('Newest.')
    expect(yourVersion()).toBeNull()
  })

  it('Use mine on a block the text no longer holds brings it back', async () => {
    const theirs = doc(para('b1', 'One as written.'), para('b3', 'Three as written.'))
    const held = doc(para('b1', 'One: my words.'), para('b3', 'Three as written.'))
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>().mockResolvedValueOnce({ value: held, theirs, mine: MINE, blocks: ['b2'] }).mockResolvedValue(true)
    await saveThatAsks(onCommit)
    await act(async () => {
      fireEvent.click(within(yourVersion()!).getByRole('button', { name: 'Use mine' }))
    })
    await settle()
    expect(saved(onCommit.mock.calls[1][0]).map((b) => `${b.id}:${b.runs[0].text}`)).toContain('b2:Two: my words.')
  })

  it('a block they deleted that you changed: Dismiss takes it out', async () => {
    const theirs = doc(para('b1', 'One as written.'), para('b3', 'Three as written.'))
    const held = doc(para('b1', 'One: my words.'), para('b2', 'Two: my words.'), para('b3', 'Three as written.'))
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>().mockResolvedValueOnce({ value: held, theirs, mine: MINE, blocks: ['b2'] }).mockResolvedValue(true)
    await saveThatAsks(onCommit)
    await act(async () => {
      fireEvent.click(within(yourVersion()!).getByRole('button', { name: 'Dismiss' }))
    })
    await settle()
    expect(saved(onCommit.mock.calls[1][0]).map((b) => b.id)).toEqual(['b1', 'b3'])
  })

  it('leaving the page before choosing saves nothing, and hands the app your text with your version of the block', async () => {
    const onLeftUnsaved = vi.fn<(unsaved?: string) => void>()
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => asks())
    const { unmount } = await saveThatAsks(onCommit, { onLeftUnsaved })
    unmount()
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(onLeftUnsaved).toHaveBeenCalledTimes(1)
    expect(saved(onLeftUnsaved.mock.calls[0][0]!).map((b) => `${b.id}:${b.runs[0].text}`)).toEqual(['b1:One: my words.', 'b2:Two: my words.', 'b3:Three: theirs too.'])
  })

  it('their save showing up afterwards does not replace what you are choosing in', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => asks())
    const { rerender } = await saveThatAsks(onCommit)
    rerender(<Doc value={THEIRS} onCommit={onCommit} />)
    await settle()
    expect(textNow()).toBe('One: my words.|Two: their words.|Three: theirs too.')
    expect(yourVersion()).toBeTruthy()
  })

  it('a page opened before the text changed says so above it, in the same shape', async () => {
    await saveThatAsks(async () => asks({ sinceOpened: true }))
    expect(screen.getByText('This page changed since you opened it.')).toBeTruthy()
    expect(yourVersion()).toBeTruthy()
  })
})

describe('the sign-in ending', () => {
  /** An app's held-typing store, by key. */
  function store() {
    const held = new Map<string, string>()
    const readers = new Map<string, () => string | undefined>()
    let ending = false
    const hold: HeldTyping = {
      text: (key) => held.get(key),
      release: (key) => void held.delete(key),
      register: (key, read) => {
        readers.set(key, read)
        return () => {
          readers.delete(key)
          if (!ending) held.delete(key)
        }
      },
      ended: () => ending,
    }
    const end = () => {
      ending = true
      for (const [key, read] of readers) {
        const text = read()
        if (text) held.set(key, text)
      }
    }
    const back = () => {
      ending = false
    }
    return { hold, end, back }
  }

  it('what was typed is in the editor again, unsaved, when it opens after the tap; nothing was saved on the way out', async () => {
    const { hold, end, back } = store()
    const onCommit = vi.fn(async () => true)
    const first = render(<Doc hold={hold} holdKey="doc-1" onCommit={onCommit} />)
    await type(' typed before the end')
    act(() => end())
    first.unmount()
    await settle()
    expect(onCommit).not.toHaveBeenCalled()
    back()
    render(<Doc hold={hold} holdKey="doc-1" onCommit={onCommit} />)
    expect(editorOf().getText()).toBe('First line typed before the end')
    await leave()
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(hold.text('doc-1')).toBeUndefined()
  })

  it('the blur as the editor closes after the ending saves nothing', async () => {
    const { hold, end } = store()
    const onCommit = vi.fn(async () => true)
    render(<Doc hold={hold} holdKey="doc-1" onCommit={onCommit} />)
    await type(' typed before the end')
    act(() => end())
    await leave()
    expect(onCommit).not.toHaveBeenCalled()
  })
})

/**
 * LFB-31: a text is saved as it loses focus, so a tab closed with the caret in it, or before that save was answered,
 * lost the words with no word about it.
 */
describe('the page closing', () => {
  /** An app's store that outlives the page, with nothing held from a sign-in ending. */
  function store() {
    const left = new Map<string, KeptTyping>()
    let ending = false
    const hold: HeldTyping = {
      text: () => undefined,
      release: () => {},
      register: () => () => {},
      ended: () => ending,
      kept: { read: (key) => left.get(key), keep: (key, text) => void left.set(key, text), release: (key) => void left.delete(key) },
    }
    return { hold, left, end: () => void (ending = true) }
  }
  /** The page goes as a browser takes it: `pagehide`, and nothing unmounts or is answered after it. */
  const close = () => act(() => void window.dispatchEvent(new Event('pagehide')))
  const firstLine = doc(para('p1', 'First line'))
  const words = (call: unknown[]) => JSON.stringify(call[0])

  it('with the caret still in the text: the words are there when it opens again, and are saved', async () => {
    const { hold, left } = store()
    const never = vi.fn(async () => true)
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={never} />)
    await type(' and more')
    close()
    expect(never).not.toHaveBeenCalled()
    document.body.innerHTML = ''

    const onCommit = vi.fn(async (..._args: unknown[]) => true)
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={onCommit} />)
    await settle()
    expect(editorOf().getText()).toBe('First line and more')
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(words(onCommit.mock.calls[0])).toContain('First line and more')
    expect(onCommit.mock.calls[0][2]).toBe(firstLine)
    expect(left.size).toBe(0)
  })

  it('that save had gone through and the words were deleted since: the text is as it is now, and nothing stays kept', async () => {
    const { hold, left } = store()
    const mine = doc(para('p1', 'First line'), para('p2', 'Deleted since'))
    left.set('doc-1', { doc: JSON.stringify(codec.read(mine, 'blocks')), from: firstLine })
    const onCommit = vi.fn(async () => ({ value: firstLine, theirs: firstLine, mine, blocks: [] }))
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" merges onCommit={onCommit} />)
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(editorOf().getText()).toBe('First line')
    expect(left.size).toBe(0)
  })

  it('keeps the words while you are still typing, so a crash or a browser that gives the page no time loses none', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const { hold, left } = store()
    const onCommit = vi.fn(async () => true)
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={onCommit} />)
    await type(' and more')
    act(() => void vi.advanceTimersByTime(1000))
    expect(left.get('doc-1')?.doc).toContain('First line and more')
    expect(onCommit).not.toHaveBeenCalled()
    await leave()
    expect(left.size).toBe(0)
  })

  it('keeps what was typed while a save was out once that save is answered', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const { hold, left } = store()
    let answer: (ok: boolean) => void = () => {}
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={() => new Promise<boolean>((resolve) => (answer = resolve))} />)
    await type(' saved')
    await leave()
    await type(' and typed since')
    act(() => void vi.advanceTimersByTime(1000))
    await act(async () => answer(true))
    act(() => void vi.advanceTimersByTime(1000))
    expect(left.get('doc-1')?.doc).toContain('First line saved and typed since')
    expect(left.get('doc-1')?.from).toContain('First line saved')
  })

  it('before the save was answered: it is saved when the page opens again', async () => {
    const { hold, left } = store()
    const unanswered = vi.fn(() => new Promise<boolean>(() => {}))
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={unanswered} />)
    await type(' and more')
    await leave()
    expect(unanswered).toHaveBeenCalledTimes(1)
    document.body.innerHTML = ''

    const onCommit = vi.fn(async (..._args: unknown[]) => true)
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={onCommit} />)
    await settle()
    expect(words(onCommit.mock.calls[0])).toContain('First line and more')
    expect(left.size).toBe(0)
  })

  it('the save went through though its answer was never heard: nothing is sent again, and nothing stays kept', async () => {
    const { hold, left } = store()
    let sent = ''
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={(value) => new Promise<boolean>(() => void (sent = value))} />)
    await type(' and more')
    await leave()
    document.body.innerHTML = ''

    const onCommit = vi.fn(async () => true)
    render(<Doc value={sent} hold={hold} holdKey="doc-1" onCommit={onCommit} />)
    await settle()
    expect(onCommit).not.toHaveBeenCalled()
    expect(left.size).toBe(0)
  })

  it('someone saved since: yours is saved as edited from the text you had, so theirs is merged with, never replaced', async () => {
    const { hold } = store()
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" merges onCommit={async () => true} />)
    await type(' and more')
    close()
    document.body.innerHTML = ''

    const theirs = doc(para('p1', 'First line'), para('p2', 'Theirs'))
    const onCommit = vi.fn(async (..._args: unknown[]) => true)
    render(<Doc value={theirs} hold={hold} holdKey="doc-1" merges onCommit={onCommit} />)
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(onCommit.mock.calls[0][2]).toBe(firstLine)
  })

  it('someone saved since, in an app that does not merge: it waits for you to choose', async () => {
    const { hold } = store()
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={async () => true} />)
    await type(' and more')
    close()
    document.body.innerHTML = ''

    const onCommit = vi.fn(async () => true)
    render(<Doc value={doc(para('p1', 'Theirs'))} hold={hold} holdKey="doc-1" onCommit={onCommit} />)
    await settle()
    expect(onCommit).not.toHaveBeenCalled()
    expect(editorOf().getText()).toBe('First line and more')
    expect(screen.getByRole('button', { name: 'Load it' })).toBeTruthy()
  })

  it('refused when it opens again: the words stay kept', async () => {
    const { hold, left } = store()
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={async () => true} />)
    await type(' and more')
    close()
    document.body.innerHTML = ''
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={async () => false} />)
    await settle()
    expect(editorOf().getText()).toBe('First line and more')
    expect(left.size).toBe(1)
  })

  it('read-only a moment after the last key, as a page archived meanwhile turns: the words are kept', async () => {
    const { hold, left } = store()
    const onCommit = vi.fn(async () => true)
    const { rerender } = render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={onCommit} />)
    await type(' and more')
    rerender(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={onCommit} readOnly />)
    await settle()
    expect(onCommit).not.toHaveBeenCalled()
    expect(left.get('doc-1')?.doc).toContain('First line and more')
  })

  it('read-only with somebody else’s words while a save is out: what was typed since that save stays kept', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const { hold, left } = store()
    let answer: (ok: boolean) => void = () => {}
    const onCommit = () => new Promise<boolean>((resolve) => (answer = resolve))
    const { rerender } = render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={onCommit} />)
    await type(' saved')
    await leave()
    await type(' and typed since')
    rerender(<Doc value={doc(para('p1', 'Theirs'))} hold={hold} holdKey="doc-1" onCommit={onCommit} readOnly />)
    await act(async () => answer(true))
    act(() => void vi.advanceTimersByTime(1000))
    expect(left.get('doc-1')?.doc).toContain('First line saved and typed since')
  })

  it('keeps nothing when all of it is saved, and nothing once the sign-in has ended', async () => {
    const { hold, left, end } = store()
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={async () => true} />)
    await type(' and more')
    await leave()
    close()
    expect(left.size).toBe(0)
    await type(' again')
    end()
    close()
    expect(left.size).toBe(0)
  })

  it('a page back from the browser’s cache that is then saved keeps nothing', async () => {
    const { hold, left } = store()
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={async () => true} />)
    await type(' and more')
    close()
    expect(left.size).toBe(1)
    await leave()
    expect(left.size).toBe(0)
  })

  it('read only when it opens again: nothing is put back or sent', async () => {
    const { hold } = store()
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" onCommit={async () => true} />)
    await type(' and more')
    close()
    document.body.innerHTML = ''
    const onCommit = vi.fn(async () => true)
    render(<Doc value={firstLine} hold={hold} holdKey="doc-1" readOnly onCommit={onCommit} />)
    await settle()
    expect(editorOf().getText()).toBe('First line')
    expect(onCommit).not.toHaveBeenCalled()
  })
})

describe('the placeholder', () => {
  it('is said on an empty line, and not over a heading or a list chosen on it (PEE-120)', () => {
    render(<Doc value="" placeholder="Write something" />)
    expect(screen.getByText('Write something')).toBeTruthy()
    act(() => void editorOf().commands.setHeading({ level: 1 }))
    expect(screen.queryByText('Write something')).toBeNull()
    act(() => void editorOf().commands.setParagraph())
    expect(screen.getByText('Write something')).toBeTruthy()
    act(() => void editorOf().commands.toggleBulletList())
    expect(screen.queryByText('Write something')).toBeNull()
  })
})

describe('[ and /', () => {
  it('[ opens the list the app supplies, and a pick puts the chip in the text', async () => {
    render(<Doc references={references} />)
    await type(' [')
    expect(screen.getByRole('listbox', { name: 'Items' })).toBeTruthy()
    await press('Enter')
    const chips: unknown[] = []
    editorOf().state.doc.descendants((node) => void (node.type.name === 'reference' && chips.push(node.attrs.uri)))
    expect(chips).toEqual([ITEM_URI])
  })

  it('without the app’s lists, [ is a bracket', async () => {
    render(<Doc />)
    await type(' [')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('/ offers Format and Insert: Table, File, Upload and Mention, each when the app can do it', async () => {
    render(<Doc references={references} mentions={mentions} upload={async () => ({})} />)
    await type(' /')
    // A row reads as its label and the key it is typed with; Insert in this order.
    const rows = options()
    expect(rows).toEqual(expect.arrayContaining(['Text', 'Checklist[]', 'Note']))
    expect(rows.slice(-4)).toEqual(['Table', 'File[', 'Upload', 'Mention@'])
    await press('Escape')
    cleanup()
    render(<Doc />)
    await type(' /')
    expect(options().slice(-1)).toEqual(['Table'])
  })

  it('/ → Upload opens the file dialog, and that dialog taking focus does not save', async () => {
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    const onCommit = vi.fn(async () => true)
    render(<Doc upload={async () => ({})} onCommit={onCommit} />)
    await type(' /upload')
    await press('Enter')
    expect(click).toHaveBeenCalledTimes(1)
    await leave()
    expect(onCommit).not.toHaveBeenCalled()
  })

  it.each([
    ['File', '/file', 'Items'],
    ['Mention', '/mention', 'People'],
  ])('/ → %s opens its list', async (_row, typed, list) => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame'] })
    render(<Doc references={references} mentions={mentions} />)
    await type(` ${typed}`)
    // The row Enter picks is the one named so, not another the word also finds.
    expect(within(screen.getByRole('listbox', { name: 'Commands' })).getAllByRole('option')[0].textContent).toMatch(new RegExp(`^${_row}`))
    await press('Enter')
    await act(async () => {
      vi.advanceTimersToNextFrame()
    })
    expect(screen.getByRole('listbox', { name: list })).toBeTruthy()
  })
})

describe('@', () => {
  it('lists the people the app supplies who have a key, and a pick writes a reference to their npub', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => true)
    render(<Doc mentions={mentions} onCommit={onCommit} />)
    await type(' @')
    // The names offered; each row also draws the face before its name.
    const offered = options()
    expect(offered).toHaveLength(2)
    expect(offered[0]).toMatch(/Person one$/)
    expect(offered[1]).toMatch(/Person two$/)
    await press('Enter')
    await leave()
    const runs = saved(onCommit.mock.calls[0][0])[0].runs
    expect(runs[1].marks).toEqual([{ type: 'reference', attrs: { uri: `nostr:${encodeNpub(KEY_ONE)}` } }])
  })

  it('a save that names someone new adds them; a typo fix in a text that already names them adds nobody', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => true)
    const { unmount } = render(<Doc mentions={mentions} onCommit={onCommit} />)
    await type(' @')
    await press('Enter')
    await leave()
    const [named, , from] = onCommit.mock.calls[0]
    expect(newlyNamedPeople({ content: named, format: 'estiva-blocks-1' }, { content: from, format: 'estiva-blocks-1' })).toEqual([KEY_ONE])
    unmount()
    await settle()

    onCommit.mockClear()
    render(<Doc value={named} mentions={mentions} onCommit={onCommit} />)
    await type('x', 3)
    await leave()
    const [fixed, , before] = onCommit.mock.calls[0]
    expect(before).toBe(named)
    expect(newlyNamedPeople({ content: fixed, format: 'estiva-blocks-1' }, { content: before, format: 'estiva-blocks-1' })).toEqual([])
  })
})

describe('links', () => {
  const URL_ = 'https://example.com/plan'
  async function pasteOver(from: number, to: number, text: string) {
    await act(async () => {
      const editor = editorOf()
      editor.commands.setTextSelection({ from, to })
      const event = { clipboardData: { getData: (kind: string) => (kind === 'text/plain' ? text : ''), files: [], items: [] }, preventDefault: () => {} } as unknown as ClipboardEvent
      const slice = new Slice(Fragment.from(editor.state.schema.text(text)), 0, 0)
      editor.view.someProp('handlePaste', (handle) => handle(editor.view, event, slice))
    })
  }

  it('a URL pasted over words links them, and the link is still on the words after a save and a reload', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => true)
    render(<Doc value={doc(para('a1', 'see the plan now'))} onCommit={onCommit} />)
    await pasteOver(5, 13, URL_)
    await leave()
    const value = onCommit.mock.calls[0][0]
    expect(saved(value)[0].runs).toEqual([
      { text: 'see ', marks: [] },
      { text: 'the plan', marks: [{ type: 'link', attrs: { href: URL_ } }] },
      { text: ' now', marks: [] },
    ])
    cleanup()
    render(<Doc value={value} />)
    const link = document.querySelector('.ProseMirror a')
    expect(link?.textContent).toBe('the plan')
    expect(link?.getAttribute('href')).toBe(URL_)
  })

  it('a URL pasted over words in a callout or a list item links them too', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => true)
    const value = JSON.stringify({
      type: 'doc',
      content: [
        { type: 'blockquote', id: 'q1', attrs: { tone: 'note' }, content: [{ type: 'text', text: 'the note' }] },
        { type: 'bulletList', id: 'l1', content: [{ type: 'listItem', id: 'i1', content: [{ type: 'text', text: 'the item' }] }] },
      ],
    })
    render(<Doc value={value} onCommit={onCommit} />)
    // Inside the quote's paragraph: 1 opens the quote, 2 its paragraph; "note" starts 4 characters in.
    await pasteOver(6, 10, URL_)
    // The item's words start after the list, the item and its paragraph open.
    const at = editorOf().state.doc.child(0).nodeSize + 3
    await pasteOver(at + 4, at + 8, `${URL_}/two`)
    await leave()
    const out = JSON.parse(onCommit.mock.calls[0][0]) as { content: { content: { text: string; marks?: unknown[]; content?: { text: string; marks?: unknown[] }[] }[] }[] }
    expect(out.content[0].content).toEqual([{ type: 'text', text: 'the ' }, { type: 'text', text: 'note', marks: [{ type: 'link', attrs: { href: URL_ } }] }])
    expect(out.content[1].content[0].content).toEqual([{ type: 'text', text: 'the ' }, { type: 'text', text: 'item', marks: [{ type: 'link', attrs: { href: `${URL_}/two` } }] }])
  })

  it('a link keeps the keys this version does not know through a save', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => true)
    render(<Doc value={doc(para('a1', 'the plan', [{ type: 'link', attrs: { href: URL_, title: 'Kept' } }]), para('b2', 'Second'))} onCommit={onCommit} />)
    await type('!', 'end')
    await leave()
    expect(saved(onCommit.mock.calls[0][0])[0].runs).toEqual([{ text: 'the plan', marks: [{ type: 'link', attrs: { href: URL_, title: 'Kept' } }] }])
  })

  /** A click on the element `pick` finds, as ProseMirror hands one to the editor. */
  async function clickOn(pick: (root: Element) => Element | null) {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    await act(async () => {
      const { view } = editorOf()
      const target = pick(view.dom)
      expect(target).toBeTruthy()
      view.someProp('handleClick', (handle) => handle(view, 1, { button: 0, target } as unknown as MouseEvent))
    })
    return open
  }

  it('a click on a link on words or on a bare address opens it in a new tab that cannot reach this one', async () => {
    render(<Doc value={doc(para('a1', 'the plan', [{ type: 'link', attrs: { href: URL_ } }]), para('b2', `see ${URL_}/bare now`))} />)
    const onWords = await clickOn((root) => root.querySelector('a'))
    expect(onWords).toHaveBeenCalledWith(URL_, '_blank', 'noopener,noreferrer')
    onWords.mockRestore()
    const bare = await clickOn((root) => root.querySelector('[data-bare-link]'))
    expect(bare).toHaveBeenCalledWith(`${URL_}/bare`, '_blank', 'noopener,noreferrer')
  })

  it('a chip saved with a javascript: address opens nothing when clicked', async () => {
    const evil = 'javascript://example.com/%0aalert(1)'
    render(<Doc value={doc(para('a1', evil, [{ type: 'link', attrs: { href: evil } }]))} />)
    const open = await clickOn((root) => root.querySelector('[data-reference]') ?? root.querySelector('p'))
    expect(open).not.toHaveBeenCalled()
  })

  it('an address typed into the text is saved as the text it is', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => true)
    render(<Doc onCommit={onCommit} />)
    await type(` ${URL_} `)
    await leave()
    expect(saved(onCommit.mock.calls[0][0])[0].runs).toEqual([{ text: `First line ${URL_} `, marks: [] }])
  })
})

describe('blocks', () => {
  it('each block keeps its id through editing, so what is anchored to it stays on it', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => true)
    render(<Doc value={doc(para('a1', 'One'), para('b2', 'Two'), para('c3', 'Three'))} onCommit={onCommit} />)
    await type(' changed', 4)
    await act(async () => {
      editorOf().chain().focus('end').splitBlock().insertContent('Four').run()
    })
    await leave()
    const ids = saved(onCommit.mock.calls[0][0]).map((block) => block.id)
    expect(ids.slice(0, 3)).toEqual(['a1', 'b2', 'c3'])
    expect(ids[3]).toMatch(/\S/)
    expect(new Set(ids).size).toBe(4)
  })

  it('a checklist, a callout and a table come through a save as they were', async () => {
    const value = JSON.stringify({
      type: 'doc',
      content: [
        { type: 'bulletList', id: 'l1', content: [{ type: 'listItem', id: 'i1', attrs: { checked: true }, content: [{ type: 'text', text: 'done' }] }] },
        { type: 'blockquote', id: 'q1', attrs: { tone: 'warning' }, content: [{ type: 'text', text: 'careful' }] },
        {
          type: 'table',
          id: 't1',
          content: [{ type: 'tableRow', id: 'r1', content: [{ type: 'tableHeader', id: 'h1', attrs: { colspan: 1, rowspan: 1 }, content: [{ type: 'paragraph', id: 'p1', content: [{ type: 'text', text: 'a' }] }] }] }],
        },
        para('a1', 'Last'),
      ],
    })
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => true)
    render(<Doc value={value} onCommit={onCommit} />)
    await type('!', 'end')
    await leave()
    const out = JSON.parse(onCommit.mock.calls[0][0]) as { content: object[] }
    expect(out.content.slice(0, 3)).toEqual((JSON.parse(value) as { content: object[] }).content.slice(0, 3))
  })

  it('a pasted picture is uploaded and placed; without an upload the paste is not taken', async () => {
    const upload = vi.fn(async (file: File) => ({ url: 'https://files.example/one.png', m: 'image/png', x: 'f'.repeat(64), size: file.size, filename: file.name }))
    render(<Doc upload={upload} />)
    const picture = new File(['png'], 'one.png', { type: 'image/png' })
    const pasteFile = async () => {
      let taken = false
      await act(async () => {
        const editor = editorOf()
        editor.commands.focus('end')
        const event = { clipboardData: { getData: () => '', files: [picture], items: [{ kind: 'file', type: 'image/png', getAsFile: () => picture }], types: ['Files'] }, preventDefault: () => {} } as unknown as ClipboardEvent
        editor.view.someProp('handlePaste', (handle) => {
          taken = handle(editor.view, event, Slice.empty) || taken
          return taken || undefined
        })
        for (let i = 0; i < 5; i++) await Promise.resolve()
      })
      return taken
    }
    expect(await pasteFile()).toBe(true)
    expect(upload).toHaveBeenCalledTimes(1)
    const files: unknown[] = []
    editorOf().state.doc.descendants((node) => void (node.type.name === 'attachment' && files.push(node.attrs.filename)))
    expect(files).toEqual(['one.png'])
    cleanup()
    render(<Doc />)
    expect(await pasteFile()).toBe(false)
  })
})

describe('a link, by where it sits', () => {
  const run = (uri: string, embed?: string) => ({ type: 'text', text: uri, marks: [{ type: 'reference', attrs: { uri, ...(embed ? { embed } : {}) } }] })
  /** The app's drawing of a link: says where it sits, and whether it is being edited; a card has room around its link. */
  const Placed = ({ uri, place, editing }: ReferenceViewProps) => {
    const link = (
      <a href={`/o/${uri}`} data-place={place ?? 'none'} data-editing={String(!!editing)} onClick={(event) => event.preventDefault()}>
        Item
      </a>
    )
    return place === 'card' ? <span data-testid="card">{link} Summary</span> : link
  }
  const places = () => [...document.querySelectorAll('[data-place]')].map((el) => el.getAttribute('data-place'))
  const editing = () => [...document.querySelectorAll('[data-editing]')].map((el) => el.getAttribute('data-editing'))

  it('is being edited only while the caret is on its line: elsewhere, and once the editor is left, it can preview', async () => {
    const value = doc(
      { type: 'paragraph', id: 'a1', content: [{ type: 'text', text: 'See ' }, run(ITEM_URI)] },
      { type: 'paragraph', id: 'a2', content: [{ type: 'text', text: 'And ' }, run(ITEM_URI)] },
    )
    render(<Doc value={value} referenceView={Placed} />)
    await screen.findAllByRole('link', { name: 'Item' })
    expect(editing()).toEqual(['false', 'false'])
    // The caret placed at once, focused: Tiptap's own `focus` command focuses a frame later, which could land after `leave`.
    const caretAt = (at: (size: number) => number) =>
      act(async () => {
        const { view, state } = editorOf()
        view.focus()
        view.dispatch(state.tr.setSelection(TextSelection.create(state.doc, at(state.doc.content.size))))
      })
    await caretAt(() => 2)
    expect(editing()).toEqual(['true', 'false'])
    await caretAt((size) => size - 1)
    expect(editing()).toEqual(['false', 'true'])
    await leave()
    expect(editing()).toEqual(['false', 'false'])
  })

  it('draws as its row alone on its line, its chip in a sentence, and its card in the row\'s place once chosen', async () => {
    const value = doc(
      { type: 'paragraph', id: 'a1', content: [run(ITEM_URI)] },
      { type: 'paragraph', id: 'a2', content: [{ type: 'text', text: 'See ' }, run(ITEM_URI)] },
      { type: 'paragraph', id: 'a3', content: [run(ITEM_URI, 'detailed')] },
    )
    render(<Doc value={value} referenceView={Placed} />)
    await screen.findAllByRole('link', { name: 'Item' })
    expect(places()).toEqual(['row', 'chip', 'card'])
  })

  it('turns from its row into its chip as words are typed before it, and back when they are taken away', async () => {
    render(<Doc value={doc({ type: 'paragraph', id: 'a1', content: [run(ITEM_URI)] })} referenceView={Placed} />)
    await screen.findByRole('link', { name: 'Item' })
    expect(places()).toEqual(['row'])
    await act(async () => editorOf().chain().focus().insertContentAt(1, 'See ').run())
    expect(places()).toEqual(['chip'])
    await act(async () => editorOf().chain().focus().deleteRange({ from: 1, to: 5 }).run())
    expect(places()).toEqual(['row'])
  })

  it('Show as Card on a lone link saves its card, and Show as Row saves it without one', async () => {
    const onCommit = vi.fn<DocumentEditorProps['onCommit']>(async () => true)
    render(<Doc value={doc({ type: 'paragraph', id: 'a1', content: [run(ITEM_URI)] })} referenceView={Placed} onCommit={onCommit} />)
    const choose = async (label: 'Row' | 'Card') => {
      await act(async () => editorOf().view.focus())
      // A card's own link follows; its empty space opens the menu.
      fireEvent.click(screen.queryByTestId('card') ?? (await screen.findByRole('link', { name: 'Item' })))
      fireEvent.mouseDown(await screen.findByRole('menuitemradio', { name: label }))
      await leave()
    }
    await choose('Card')
    expect(places()).toEqual(['card'])
    expect(saved(onCommit.mock.calls[0][0])[0].runs[0].marks).toEqual([{ type: 'reference', attrs: { uri: ITEM_URI, embed: 'detailed' } }])
    await choose('Row')
    expect(places()).toEqual(['row'])
    expect(saved(onCommit.mock.calls[1][0])[0].runs[0].marks).toEqual([{ type: 'reference', attrs: { uri: ITEM_URI } }])
  })
})

describe('reading', () => {
  it('read only, nothing can be typed or saved, and the text is drawn the same', async () => {
    const onCommit = vi.fn(async () => true)
    render(<Doc readOnly onCommit={onCommit} references={references} mentions={mentions} />)
    const view = screen.getByRole('textbox', { name: 'Document' })
    expect(view.getAttribute('contenteditable')).toBe('false')
    expect(view.textContent).toBe('First line')
    // Still focusable, so a selection's strip, and Comment on it, can show.
    expect(view.getAttribute('tabindex')).toBe('0')
    await act(async () => {
      editorOf().commands.focus()
    })
    await leave()
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('the strip has Comment only when the app switches comments on', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const onCommentOnSelection = vi.fn()
    const select = async () => {
      const editor = editorOf()
      vi.spyOn(editor.view, 'hasFocus').mockReturnValue(true)
      vi.spyOn(editor.view, 'coordsAtPos').mockReturnValue({ top: 10, bottom: 20, left: 10, right: 20 })
      act(() => {
        editor.commands.setTextSelection({ from: 1, to: 6 })
      })
      await act(async () => {
        await vi.advanceTimersByTimeAsync(400)
      })
    }
    render(<Doc readOnly onCommentOnSelection={onCommentOnSelection} />)
    await select()
    fireEvent.click(await screen.findByRole('button', { name: 'Comment' }))
    expect(onCommentOnSelection).toHaveBeenCalledTimes(1)
    cleanup()
    render(<Doc />)
    await select()
    expect(screen.getByRole('button', { name: 'Bold' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Comment' })).toBeNull()
  })
})
