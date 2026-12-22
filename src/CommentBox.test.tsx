// @vitest-environment jsdom
/**
 * The shared comment box (COMM-2): what its page says it owns — the keys,
 * sending held or shown at once, a refusal putting the words back, the edit
 * mode, drafts, files and the read-only line.
 */
import { act, Suspense, use, useLayoutEffect, useState } from 'react'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { LinkChips } from './LinkChips'
import { Extension, type Editor } from '@tiptap/core'
import { Fragment, Slice } from '@tiptap/pm/model'
import type { JSONContent } from '@tiptap/react'
import { encodeNaddr, encodeNevent } from '@estiva-app/protocol'
import type { ReferenceViewProps } from './BlockNodes'
import { CommentBox, commentBoxRows, keepCommentBoxWarm, type BoxUnder, type CommentBoxDraft, type CommentBoxEdit, type CommentBoxProps, type SendAnswer, type UploadAnswer } from './CommentBox'
import type { MentionPerson, ReferenceSection } from './ComposerTriggers'
import { ConversationCard } from './ConversationCard'
import { ConversationLayout } from './ConversationLayout'
import { forgetHeldSends, leavingToSignIn } from './heldSend'

const PEOPLE: MentionPerson[] = [{ id: 'one', name: 'Person one', pubkey: 'b'.repeat(64) }]
const INSERT = [commentBoxRows.file, commentBoxRows.mention, commentBoxRows.urgent, commentBoxRows.reference]

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
  Element.prototype.getClientRects = () => [] as unknown as DOMRectList
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList
  Range.prototype.getBoundingClientRect = () => new DOMRect()
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  // Only the clock: a list closing gives Enter 100ms of grace (suggestionPopup), which must not reach the next test.
  vi.useFakeTimers({ toFake: ['Date'] })
})

afterEach(() => {
  cleanup()
  vi.setSystemTime(Date.now() + 1000)
})

/** A promise the test answers. */
function later<T>() {
  let answer!: (value: T) => void
  const promise = new Promise<T>((resolve) => {
    answer = resolve
  })
  return { promise, answer }
}

const editorOf = (): Editor => (document.querySelector('.ProseMirror') as unknown as { editor: Editor }).editor

const textOf = (body: JSONContent): string => (body.text ?? '') + (body.content ?? []).map(textOf).join('')

async function type(text: string) {
  await act(async () => {
    editorOf().chain().focus('end').insertContent(text).run()
  })
}

async function press(key: string, init: KeyboardEventInit = {}) {
  await act(async () => {
    const editor = editorOf()
    editor.view.someProp('handleKeyDown', (handle) => handle(editor.view, new KeyboardEvent('keydown', { key, ...init })))
  })
}

/** Lets an answer reach the box: it passes through a few promises on the way. */
async function settle() {
  await act(async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve()
  })
}

function Box(props: Partial<CommentBoxProps>) {
  return <CommentBox people={PEOPLE} insert={INSERT} label="Write" placeholder="Write…" send={async () => ({ accepted: true })} {...props} />
}

describe('sending, held until the relay answers', () => {
  it('Enter sends the words and the box holds them, shut, until it is accepted; then it is empty', async () => {
    const answer = later<SendAnswer>()
    const send = vi.fn<CommentBoxProps['send']>(() => answer.promise)
    render(<Box send={send} />)
    await type('Hello there')
    await press('Enter')
    expect(send).toHaveBeenCalledTimes(1)
    expect(textOf(send.mock.calls[0][0])).toBe('Hello there')
    expect(screen.getByText('Sending…')).toBeTruthy()
    expect(editorOf().isEditable).toBe(false)
    expect(editorOf().getText()).toBe('Hello there')
    answer.answer({ accepted: true })
    await settle()
    expect(editorOf().getText()).toBe('')
    expect(screen.queryByText('Sending…')).toBeNull()
  })

  it('a refusal keeps the words in the box and says why under it in plain words, never the relay’s', async () => {
    render(<Box send={async () => ({ accepted: false, reason: 'invalid: content exceeds maximum size of 262144 bytes' })} />)
    await type('Hello there')
    await press('Enter')
    await settle()
    expect(editorOf().getText()).toBe('Hello there')
    expect(screen.getByText('Not sent: it is too long. Your text is back in the box.')).toBeTruthy()
    expect(screen.queryByText(/262144|invalid:/)).toBeNull()
  })

  it('a reply refused because its message was deleted says the message was deleted, and the text stays in the box', async () => {
    render(<Box reply send={async () => ({ accepted: false, reason: 'invalid: reply parent not found in this team' })} />)
    await type('Hello there')
    await press('Enter')
    await settle()
    expect(editorOf().getText()).toBe('Hello there')
    expect(screen.getByText('Not sent: this message was deleted, or you can no longer write here. Your text is back in the box.')).toBeTruthy()
  })

  it('a reply shown at once and refused because its message was deleted says so, with the text put back', async () => {
    render(<Box reply showsAtOnce send={async () => ({ accepted: false, reason: 'invalid: reply parent not found in this team' })} />)
    await type('Hello there')
    await press('Enter')
    await settle()
    expect(editorOf().getText()).toBe('Hello there')
    expect(screen.getByText('Not sent: this message was deleted, or you can no longer write here. Your text is back in the box.')).toBeTruthy()
  })

  it('a new message refused as on a deleted message says you can no longer write here, not that a message was deleted', async () => {
    render(<Box send={async () => ({ accepted: false, reason: 'invalid: reply target event not found' })} />)
    await type('Hello there')
    await press('Enter')
    await settle()
    expect(screen.getByText('Not sent: you can no longer write here. Your text is back in the box.')).toBeTruthy()
  })

  it('a send that throws says something went wrong, not the error', async () => {
    render(<Box send={async () => Promise.reject(new TypeError('Failed to fetch'))} />)
    await type('Hello there')
    await press('Enter')
    await settle()
    expect(screen.getByText('Not sent: something went wrong, try again. Your text is back in the box.')).toBeTruthy()
    expect(editorOf().isEditable).toBe(true)
  })

  it('Ctrl/Cmd+Enter sends as Enter does; Shift+Enter does not send', async () => {
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box send={send} />)
    await type('One')
    await press('Enter', { shiftKey: true })
    expect(send).not.toHaveBeenCalled()
    await press('Enter', { ctrlKey: true })
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('an empty box sends nothing', async () => {
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box send={send} />)
    await type('   ')
    await press('Enter')
    expect(send).not.toHaveBeenCalled()
  })
})

/**
 * In a ConversationLayout's box (C1 of the audit of 2 November): the reader's own comment brings them down to it as it
 * is drawn, before the relay has answered, scrolled up or not (Peek's OPT-6, which Peek wired by hand). jsdom has no
 * layout: every box says the same heights, and only the comments' box's offset is read.
 */
describe('sending, in a ConversationLayout', () => {
  const comments = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ id: `c${i}`, card: <ConversationCard author={{ name: 'Person one' }} time="11:08 AM">{`Comment ${i}`}</ConversationCard> }))
  const heights = { scroll: 1000 }
  const kept = (['scrollHeight', 'clientHeight'] as const).map((p) => [p, Object.getOwnPropertyDescriptor(HTMLElement.prototype, p)] as const)
  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, get: () => heights.scroll })
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 400 })
  })
  afterAll(() => {
    for (const [p, d] of kept) if (d) Object.defineProperty(HTMLElement.prototype, p, d)
  })

  for (const showsAtOnce of [false, true]) {
    it(`a send brings the reader down to their comment as it is drawn, ${showsAtOnce ? 'shown at once' : 'held'}; a refused one leaves them where they are`, async () => {
      const answer = later<SendAnswer>()
      const list = { current: null as HTMLDivElement | null }
      const at = (n: number, send: CommentBoxProps['send']) => <ConversationLayout threads="beside" items={comments(n)} bodyRef={list} box={<Box showsAtOnce={showsAtOnce} send={send} />} />
      const send = vi.fn<CommentBoxProps['send']>(() => answer.promise)
      const { rerender } = render(at(8, send))
      list.current!.scrollTop = 300
      fireEvent.scroll(list.current!)
      await type('Mine')
      await press('Enter')
      expect(send).toHaveBeenCalledTimes(1)
      // Drawn before the relay answers, as the app draws it.
      heights.scroll = 1200
      rerender(at(9, send))
      expect(list.current!.scrollTop).toBe(1200)
      answer.answer({ accepted: true })
      await settle()

      // Scrolled up again; a send refused: what arrives next does not pull the reader down.
      list.current!.scrollTop = 300
      fireEvent.scroll(list.current!)
      const refused = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: false, reason: 'rate-limited' }))
      rerender(at(9, refused))
      await type('Mine again')
      await press('Enter')
      await settle()
      expect(refused).toHaveBeenCalledTimes(1)
      heights.scroll = 1400
      rerender(at(10, refused))
      expect(list.current!.scrollTop).toBe(300)
    })
  }
})

describe('sending, shown at once', () => {
  it('the box empties at once; a refusal puts the words back, says why, and tells the app', async () => {
    const answer = later<SendAnswer>()
    const onSent = vi.fn()
    const onRefused = vi.fn()
    render(<Box showsAtOnce send={() => answer.promise} onSent={onSent} onRefused={onRefused} />)
    await type('Hello there')
    await press('Enter')
    expect(editorOf().getText()).toBe('')
    expect(onSent).toHaveBeenCalledTimes(1)
    answer.answer({ accepted: false, reason: 'restricted: not a channel member' })
    await settle()
    expect(editorOf().getText()).toBe('Hello there')
    expect(onRefused).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Not sent: you can no longer write here. Your text is back in the box.')).toBeTruthy()
  })
})

describe('a send cut short by a trip to sign in (PEEKS-18)', () => {
  afterEach(() => window.sessionStorage.clear())
  const kept = () => {
    let body: JSONContent | undefined
    const draft: CommentBoxDraft = { read: () => body, write: (b) => void (body = b), clear: () => void (body = undefined) }
    return { draft, now: () => body }
  }

  for (const showsAtOnce of [true, false]) {
    const how = showsAtOnce ? 'shown at once' : 'held'
    it(`${how}: Send, then the tab leaves to sign in before the answer; back in that tab, it goes out once by itself and the box is empty`, async () => {
      const { draft, now } = kept()
      const first = vi.fn<CommentBoxProps['send']>(() => new Promise<SendAnswer>(() => {}))
      const page = render(<Box showsAtOnce={showsAtOnce} draft={draft} sendKey="topic-1" send={first} />)
      await type('Sent as the key locked')
      await press('Enter')
      expect(first).toHaveBeenCalledTimes(1)
      leavingToSignIn()
      page.unmount()
      const again = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
      render(<Box showsAtOnce={showsAtOnce} draft={draft} sendKey="topic-1" send={again} />)
      await settle()
      expect(again).toHaveBeenCalledTimes(1)
      expect(textOf(again.mock.calls[0][0])).toBe('Sent as the key locked')
      expect(editorOf().getText()).toBe('')
      expect(now()).toBeUndefined()
      // Opened once more: nothing goes out twice.
      cleanup()
      const third = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
      render(<Box showsAtOnce={showsAtOnce} draft={draft} sendKey="topic-1" send={third} />)
      await settle()
      expect(third).not.toHaveBeenCalled()
    })
  }

  it('cut short by a reload, not a trip to sign in: the words wait in the box, and nothing is sent again, even after a sign-in that follows', async () => {
    const { draft } = kept()
    const page = render(<Box showsAtOnce draft={draft} sendKey="topic-1" send={() => new Promise<SendAnswer>(() => {})} />)
    await type('Maybe already on the relay')
    await press('Enter')
    vi.setSystemTime(Date.now() + 50)
    window.dispatchEvent(new Event('pagehide'))
    page.unmount()
    // The reloaded page finds its sign-in gone and goes to sign in before the box is back.
    vi.setSystemTime(Date.now() + 50)
    leavingToSignIn()
    const again = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box showsAtOnce draft={draft} sendKey="topic-1" send={again} />)
    await settle()
    expect(again).not.toHaveBeenCalled()
    expect(editorOf().getText()).toBe('Maybe already on the relay')
  })

  it('back in another tab after the trip: the words wait in the box, unsent', async () => {
    const { draft } = kept()
    const page = render(<Box showsAtOnce draft={draft} sendKey="topic-1" send={() => new Promise<SendAnswer>(() => {})} />)
    await type('Sent from the first tab')
    await press('Enter')
    leavingToSignIn()
    page.unmount()
    window.sessionStorage.clear()
    const again = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box showsAtOnce draft={draft} sendKey="topic-1" send={again} />)
    await settle()
    expect(again).not.toHaveBeenCalled()
    expect(editorOf().getText()).toBe('Sent from the first tab')
  })

  it('a send answered before a later trip is not sent again, and words written since stay in the box', async () => {
    const { draft, now } = kept()
    const answer = later<SendAnswer>()
    const page = render(<Box showsAtOnce draft={draft} sendKey="topic-1" send={() => answer.promise} />)
    await type('First message')
    await press('Enter')
    await type('Second, still writing')
    answer.answer({ accepted: true })
    await settle()
    expect(textOf(now()!)).toBe('Second, still writing')
    leavingToSignIn()
    page.unmount()
    const again = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box showsAtOnce draft={draft} sendKey="topic-1" send={again} />)
    await settle()
    expect(again).not.toHaveBeenCalled()
    expect(editorOf().getText()).toBe('Second, still writing')
  })

  it('two sends cut short by the same trip both go out once, in the order they were sent', async () => {
    const { draft } = kept()
    const page = render(<Box showsAtOnce draft={draft} sendKey="me:topic-1" send={() => new Promise<SendAnswer>(() => {})} />)
    await type('First')
    await press('Enter')
    vi.setSystemTime(Date.now() + 10)
    await type('Second')
    await press('Enter')
    leavingToSignIn()
    page.unmount()
    const again = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box showsAtOnce draft={draft} sendKey="me:topic-1" send={again} />)
    await settle()
    expect(again.mock.calls.map((call) => textOf(call[0]))).toEqual(['First', 'Second'])
  })

  // The ways back that are not the tap: the words wait in the box and are never sent by themselves.
  const leftAndBack = async (between: () => void, backAs = 'me:topic-1') => {
    const { draft } = kept()
    const page = render(<Box showsAtOnce draft={draft} sendKey="me:topic-1" send={() => new Promise<SendAnswer>(() => {})} />)
    await type('Waiting on the key')
    await press('Enter')
    leavingToSignIn()
    page.unmount()
    between()
    const again = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box showsAtOnce draft={draft} sendKey={backAs} send={again} />)
    await settle()
    return again
  }

  it('signed out on the way: nothing is sent, by anyone', async () => {
    expect(await leftAndBack(() => forgetHeldSends())).not.toHaveBeenCalled()
  })

  it('another person signed in on the tab: nothing is sent under their name', async () => {
    expect(await leftAndBack(() => {}, 'someone-else:topic-1')).not.toHaveBeenCalled()
  })

  it('back after more than ten minutes: nothing is sent by itself, and the words are in the box', async () => {
    const again = await leftAndBack(() => vi.setSystemTime(Date.now() + 11 * 60_000))
    expect(again).not.toHaveBeenCalled()
    expect(editorOf().getText()).toBe('Waiting on the key')
  })

  // Ship's page on the way back: the box was drawn once, thrown away while another part loaded, and drawn again.
  it('the first draw of the box thrown away while another part of the page still loads: it goes out once, by itself', async () => {
    const { draft, now } = kept()
    const page = render(<Box draft={draft} sendKey="me:topic-1" send={() => new Promise<SendAnswer>(() => {})} />)
    await type('Sent as the key locked')
    await press('Enter')
    leavingToSignIn()
    page.unmount()
    const loading = later<void>()
    const again = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    function StillLoading() {
      use(loading.promise)
      return null
    }
    await act(async () => {
      render(
        <Suspense fallback={<p>Loading</p>}>
          <Box draft={draft} sendKey="me:topic-1" send={again} />
          <StillLoading />
        </Suspense>,
      )
    })
    expect(screen.getByText('Loading')).toBeTruthy()
    expect(again).not.toHaveBeenCalled()
    await act(async () => loading.answer())
    await settle()
    expect(again.mock.calls.map((call) => textOf(call[0]))).toEqual(['Sent as the key locked'])
    expect(editorOf().getText()).toBe('')
    expect(now()).toBeUndefined()
  })

  it('the ten minutes end just as the box is back, after it opened empty: the words still go out', async () => {
    const { draft } = kept()
    const page = render(<Box draft={draft} sendKey="me:topic-1" send={() => new Promise<SendAnswer>(() => {})} />)
    await type('Sent as the key locked')
    await press('Enter')
    leavingToSignIn()
    page.unmount()
    vi.setSystemTime(Date.now() + 10 * 60_000 - 1)
    const again = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    // The clock moves on between the box's draw and its effects.
    function Moment() {
      useLayoutEffect(() => void vi.setSystemTime(Date.now() + 1000), [])
      return null
    }
    render(
      <>
        <Box draft={draft} sendKey="me:topic-1" send={again} />
        <Moment />
      </>,
    )
    await settle()
    expect(again.mock.calls.map((call) => textOf(call[0]))).toEqual(['Sent as the key locked'])
    expect(editorOf().getText()).toBe('')
  })

  it('sent again and cut short by a second trip (Back on the card, not the tap): it is not sent a third time, and the words are in the box', async () => {
    const { draft } = kept()
    const page = render(<Box showsAtOnce draft={draft} sendKey="me:topic-1" send={() => new Promise<SendAnswer>(() => {})} />)
    await type('Waiting on the key')
    await press('Enter')
    leavingToSignIn()
    page.unmount()
    const stillLocked = vi.fn<CommentBoxProps['send']>(() => new Promise<SendAnswer>(() => {}))
    const back = render(<Box showsAtOnce draft={draft} sendKey="me:topic-1" send={stillLocked} />)
    await settle()
    expect(stillLocked).toHaveBeenCalledTimes(1)
    vi.setSystemTime(Date.now() + 10)
    leavingToSignIn()
    back.unmount()
    const third = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box showsAtOnce draft={draft} sendKey="me:topic-1" send={third} />)
    await settle()
    expect(third).not.toHaveBeenCalled()
    expect(editorOf().getText()).toBe('Waiting on the key')
  })
})

describe('editing', () => {
  const body: JSONContent = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Said before' }] }] }

  it('opens with what it says; Enter saves it, and Escape cancels', async () => {
    const onSave = vi.fn<CommentBoxEdit['onSave']>(async () => ({ accepted: true }))
    const onCancel = vi.fn()
    render(<Box edit={{ body, onSave, onCancel }} />)
    expect(editorOf().getText()).toBe('Said before')
    // No keys written under it (Katerina, 1 November): Cancel and Save say it.
    expect(screen.queryByText(/to cancel/)).toBeNull()
    await type(', and now')
    await press('Enter')
    expect(textOf(onSave.mock.calls[0][0])).toBe('Said before, and now')
    await press('Escape')
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  describe('words that end in a list', () => {
    const APP_URL = 'https://app.example/item/one'
    const ITEM = `nostr:${encodeNaddr({ kind: 30851, pubkey: 'a'.repeat(64), identifier: 'item-one', relays: [] })}`
    const item = (text: string, ...more: JSONContent[]): JSONContent => ({ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }, ...more] })
    const list = (...items: JSONContent[]): JSONContent => ({ type: 'bulletList', content: items })
    const View = ({ uri }: ReferenceViewProps) => <a href={`/o/${uri}`}>Linked</a>

    /** Opens the edit, lets the box's opening frame put the caret, types where it is, and saves: what is saved. */
    async function editAndType(first: JSONContent[], props: Partial<CommentBoxProps> = {}, last: JSONContent = list(item('one', list(item('two'))))) {
      vi.useFakeTimers({ toFake: ['requestAnimationFrame'] })
      try {
        const body: JSONContent = { type: 'doc', content: [{ type: 'paragraph', content: first }, last] }
        const onSave = vi.fn<CommentBoxEdit['onSave']>(async () => ({ accepted: true }))
        render(<Box edit={{ body, onSave, onCancel: () => {} }} {...props} />)
        await settle()
        await act(async () => {
          vi.advanceTimersToNextFrame()
        })
        await act(async () => {
          editorOf().chain().insertContent({ type: 'text', text: ' more' }).run()
        })
        await press('Enter')
        return onSave.mock.calls[0][0]
      } finally {
        // Back to the file's frozen clock, as the Suspense test leaves it.
        vi.useFakeTimers({ toFake: ['Date'] })
      }
    }
    const lastItem = (saved: JSONContent) => textOf(saved.content?.find((n) => n.type === 'bulletList')?.content?.[0].content?.find((n) => n.type === 'bulletList')?.content?.[0] ?? {})
    const paragraphsWithWords = (saved: JSONContent) => saved.content?.filter((n) => n.type === 'paragraph').map(textOf).filter(Boolean)

    it('an edit opens with the caret after the last word, not on an empty line under the list', async () => {
      const saved = await editAndType([{ type: 'text', text: 'Plan:' }])
      expect(lastItem(saved)).toBe('two more')
      expect(paragraphsWithWords(saved)).toEqual(['Plan:'])
    })

    it.each([
      ['a heading', { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Head' }] }],
      ['a code block', { type: 'codeBlock', content: [{ type: 'text', text: 'Head' }] }],
    ])('an edit whose words end in %s opens after its last word too', async (_kind, last) => {
      const saved = await editAndType([{ type: 'text', text: 'Plan:' }], {}, last as JSONContent)
      expect(saved.content?.map(textOf).filter(Boolean)).toEqual(['Plan:', 'Head more'])
    })

    it('an edit opens after the last word of the list when an app link in its words becomes a card as it opens', async () => {
      const chips = LinkChips.configure({ referenceOf: (url) => (url === APP_URL ? ITEM : undefined), ask: () => {} })
      const saved = await editAndType([{ type: 'text', text: 'See ' }, { type: 'text', text: APP_URL, marks: [{ type: 'link', attrs: { href: APP_URL } }] }, { type: 'text', text: ' for:' }], { extensions: [chips], referenceView: View })
      expect(lastItem(saved)).toBe('two more')
      expect(paragraphsWithWords(saved)).toEqual(['See  for:'])
    })
  })

  it('!@ opens no urgent list in an edit, and @ still does', async () => {
    render(<Box edit={{ body, onSave: async () => ({ accepted: true }), onCancel: () => {} }} />)
    await type(' !@')
    expect(screen.queryByRole('listbox', { name: 'Urgent mention' })).toBeNull()
    await type(' @')
    expect(screen.getByRole('listbox', { name: 'People' })).toBeTruthy()
    await press('Escape')
  })

  it('Escape right after closing a list cancels the edit', async () => {
    const onCancel = vi.fn()
    render(<Box edit={{ body, onSave: async () => ({ accepted: true }), onCancel }} />)
    await type(' @')
    expect(screen.getByRole('listbox')).toBeTruthy()
    await press('Escape')
    expect(onCancel).not.toHaveBeenCalled()
    await press('Escape')
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('with words selected, the first Escape closes the selection strip and keeps the edit; the next cancels', async () => {
    const onCancel = vi.fn()
    render(<Box edit={{ body, onSave: async () => ({ accepted: true }), onCancel }} />)
    // Selected and pressed in one act, so the box's opening focus (a frame later) cannot collapse the selection in between.
    await act(async () => {
      const editor = editorOf()
      editor.commands.setTextSelection({ from: 1, to: 5 })
      editor.view.someProp('handleKeyDown', (handle) => handle(editor.view, new KeyboardEvent('keydown', { key: 'Escape' })))
    })
    expect(onCancel).not.toHaveBeenCalled()
    expect(editorOf().state.selection.empty).toBe(true)
    await press('Escape')
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('a refused save keeps the words and says it was not saved, and why', async () => {
    render(<Box edit={{ body, onSave: async () => ({ accepted: false, reason: 'invalid: edit target not found or not editable by you' }), onCancel: () => {} }} />)
    await press('Enter')
    await settle()
    expect(screen.getByText('Not saved: this message was deleted, or you can no longer write here. Your changes are still in the box.')).toBeTruthy()
    expect(editorOf().getText()).toBe('Said before')
  })

  it('an edit emptied of its words and files cannot be saved, and says nothing', async () => {
    const onSave = vi.fn<CommentBoxEdit['onSave']>(async () => ({ accepted: true }))
    render(<Box edit={{ body, onSave, onCancel: () => {} }} />)
    await act(async () => {
      editorOf().commands.clearContent(true)
    })
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true)
    await press('Enter')
    expect(onSave).not.toHaveBeenCalled()
    expect(screen.queryByText(/Not saved/)).toBeNull()
  })

  it('an edit emptied of its words that keeps a file is saved', async () => {
    const onSave = vi.fn<CommentBoxEdit['onSave']>(async () => ({ accepted: true }))
    const files = [{ id: 'old', name: 'old.png', state: 'ready' as const, value: 'old-record' }]
    render(<Box edit={{ body, files, writesFiles: true, onSave, onCancel: () => {} }} />)
    await act(async () => {
      editorOf().commands.clearContent(true)
    })
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(false)
    await press('Enter')
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave.mock.calls[0][1]).toMatchObject([{ value: 'old-record' }])
  })

  it('a refusal reopened with nothing in the box does not say the changes are still there', () => {
    render(<Box edit={{ body: { type: 'doc', content: [{ type: 'paragraph' }] }, refused: 'rate-limited: slow down', onSave: async () => ({ accepted: true }), onCancel: () => {} }} />)
    expect(screen.getByText('Not saved: wait a moment, then try again.')).toBeTruthy()
  })

  it('/ offers Upload and no Urgent in an edit whose save writes files', async () => {
    render(<Box upload={async () => ({ accepted: true, value: 1 })} edit={{ body, writesFiles: true, onSave: async () => ({ accepted: true }), onCancel: () => {} }} />)
    await type(' /')
    const rows = within(screen.getByRole('listbox')).getAllByRole('option').map((o) => o.textContent ?? '')
    expect(rows.some((r) => r.startsWith('Mention'))).toBe(true)
    expect(rows.some((r) => r.startsWith('Upload'))).toBe(true)
    expect(rows.some((r) => r.startsWith('Urgent'))).toBe(false)
    // Closed here: the editor is destroyed on a timer, and a list it closes then would hold the next test's Enter.
    await press('Escape')
  })

  it('an edit whose save does not write files offers no Upload and takes no dropped file, so none is lost', async () => {
    render(<Box upload={async () => ({ accepted: true, value: 1 })} edit={{ body, onSave: async () => ({ accepted: true }), onCancel: () => {} }} />)
    expect(document.querySelector('input[type=file]')).toBeNull()
    // Dropped beside Save, so it reaches the box's own drop and not the editor's.
    await act(async () => {
      fireEvent.drop(screen.getByRole('button', { name: 'Save' }), { dataTransfer: { files: [new File(['x'], 'shot.png', { type: 'image/png' })] } })
    })
    expect(screen.queryByText('shot.png')).toBeNull()
    await type(' /')
    const rows = within(screen.getByRole('listbox')).getAllByRole('option').map((o) => o.textContent ?? '')
    expect(rows.some((r) => r.startsWith('Upload'))).toBe(false)
    await press('Escape')
  })

  it('a file added while editing uploads, Save waits for it, and it is saved with the files already there', async () => {
    const uploaded = later<UploadAnswer>()
    const onSave = vi.fn<CommentBoxEdit['onSave']>(async () => ({ accepted: true }))
    const files = [{ id: 'old', name: 'old.png', state: 'ready' as const, value: 'old-record' }]
    render(<Box upload={() => uploaded.promise} edit={{ body, files, writesFiles: true, onSave, onCancel: () => {} }} />)
    expect(screen.queryByRole('button', { name: 'Attach a file' })).toBeNull()
    const input = document.querySelector('input[type=file]') as HTMLInputElement
    expect(input).not.toBeNull()
    await act(async () => {
      fireEvent.change(input, { target: { files: [new File(['x'], 'shot.png', { type: 'image/png' })] } })
    })
    expect(screen.getByText('Uploading… Save waits for the file.')).toBeTruthy()
    await press('Enter')
    expect(onSave).not.toHaveBeenCalled()
    uploaded.answer({ accepted: true, value: 'new-record' })
    await settle()
    await press('Enter')
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave.mock.calls[0][1]).toMatchObject([{ value: 'old-record' }, { name: 'shot.png', state: 'ready', value: 'new-record' }])
  })

  it('a file that did not upload holds Save until its ✕ takes it off', async () => {
    const onSave = vi.fn<CommentBoxEdit['onSave']>(async () => ({ accepted: true }))
    render(<Box upload={async () => ({ accepted: false, reason: 'too large' })} edit={{ body, writesFiles: true, onSave, onCancel: () => {} }} />)
    const input = document.querySelector('input[type=file]') as HTMLInputElement
    expect(input).not.toBeNull()
    await act(async () => {
      fireEvent.change(input, { target: { files: [new File(['x'], 'big.mov', { type: 'video/quicktime' })] } })
    })
    await settle()
    expect(screen.getByText('Remove the file that did not upload to save.')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true)
    await press('Enter')
    expect(onSave).not.toHaveBeenCalled()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Remove big.mov' }))
    })
    await press('Enter')
    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('an edit the app reopens after a refusal says why under it as it opens', () => {
    render(<Box edit={{ body, refused: 'rate-limited: slow down', onSave: async () => ({ accepted: true }), onCancel: () => {} }} />)
    expect(screen.getByText('Not saved: wait a moment, then try again. Your changes are still in the box.')).toBeTruthy()
    expect(editorOf().getText()).toBe('Said before')
  })
})

describe('drafts', () => {
  it('keeps what is written, opens with it again, and forgets it once sent', async () => {
    let kept: JSONContent | undefined
    const draft: CommentBoxDraft = { read: () => kept, write: (b) => (kept = b), clear: () => (kept = undefined) }
    const first = render(<Box draft={draft} />)
    await type('Half written')
    first.unmount()
    expect(textOf(kept!)).toBe('Half written')
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box draft={draft} send={send} />)
    expect(editorOf().getText()).toBe('Half written')
    await press('Enter')
    await settle()
    expect(send).toHaveBeenCalledTimes(1)
    expect(kept).toBeUndefined()
  })
})

describe('files', () => {
  it('a picked file uploads, Send waits for it, and it goes out with the words', async () => {
    const uploaded = later<UploadAnswer>()
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box send={send} upload={() => uploaded.promise} />)
    const input = document.querySelector('input[type=file]') as HTMLInputElement
    await act(async () => {
      fireEvent.change(input, { target: { files: [new File(['x'], 'plan.pdf', { type: 'application/pdf' })] } })
    })
    expect(screen.getByText('Uploading… Send waits for the file.')).toBeTruthy()
    await type('See this')
    await press('Enter')
    expect(send).not.toHaveBeenCalled()
    uploaded.answer({ accepted: true, value: 'the-record' })
    await settle()
    await press('Enter')
    expect(send).toHaveBeenCalledTimes(1)
    expect(send.mock.calls[0][1]).toMatchObject([{ name: 'plan.pdf', state: 'ready', value: 'the-record' }])
  })

  it('a failed upload says why and holds Send and Enter until its ✕ takes it off', async () => {
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box send={send} upload={async () => ({ accepted: false, reason: 'upload failed: 413 {"error":"file too large: 11534336 bytes (max 10485760)"}' })} />)
    const input = document.querySelector('input[type=file]') as HTMLInputElement
    await act(async () => {
      fireEvent.change(input, { target: { files: [new File(['x'], 'big.mov', { type: 'video/quicktime' })] } })
    })
    await settle()
    expect(screen.getByText('Too large: the most is 10 MB')).toBeTruthy()
    expect(screen.queryByText('Uploading… Send waits for the file.')).toBeNull()
    await type('See this')
    expect(screen.getByText('Remove the file that did not upload to send.')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement).disabled).toBe(true)
    await press('Enter')
    expect(send).not.toHaveBeenCalled()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Remove big.mov' }))
    })
    expect(screen.queryByText('Remove the file that did not upload to send.')).toBeNull()
    await press('Enter')
    expect(send).toHaveBeenCalledTimes(1)
    expect(textOf(send.mock.calls[0][0])).toBe('See this')
    expect(send.mock.calls[0][1]).toEqual([])
  })

  it('a file over the server’s limit for its type says so on its card and never uploads', async () => {
    const upload = vi.fn<NonNullable<CommentBoxProps['upload']>>(async () => ({ accepted: true, value: 1 }))
    render(<Box upload={upload} />)
    const gif = new File(['x'], 'big.gif', { type: 'image/gif' })
    Object.defineProperty(gif, 'size', { value: 15 * 1024 * 1024 })
    await act(async () => {
      fireEvent.change(document.querySelector('input[type=file]') as HTMLInputElement, { target: { files: [gif] } })
    })
    expect(screen.getByText('Too large: the most is 10 MB')).toBeTruthy()
    expect(screen.getByText('Remove the file that did not upload to send.')).toBeTruthy()
    expect(upload).not.toHaveBeenCalled()
  })

  it('an upload that arrives after the box opened offers Upload in /', async () => {
    const { rerender } = render(<Box />)
    rerender(<Box upload={async () => ({ accepted: true, value: 1 })} />)
    await type('/')
    const rows = within(screen.getByRole('listbox')).getAllByRole('option').map((o) => o.textContent ?? '')
    expect(rows.some((r) => r.startsWith('Upload'))).toBe(true)
    expect(rows.some((r) => r.startsWith('File'))).toBe(false)
    await press('Escape')
  })

  it('no upload: no paperclip and no Upload row', async () => {
    render(<Box />)
    expect(screen.queryByRole('button', { name: 'Attach a file' })).toBeNull()
    await type('/')
    const rows = within(screen.getByRole('listbox')).getAllByRole('option').map((o) => o.textContent ?? '')
    expect(rows.some((r) => r.startsWith('Upload'))).toBe(false)
    await press('Escape')
  })
})

describe('read-only', () => {
  it('a line saying why takes the box’s place', () => {
    render(<Box closed={{ reason: 'Archived. It takes no new comments.' }} />)
    expect(screen.getByText('Archived. It takes no new comments.')).toBeTruthy()
    expect(document.querySelector('.ProseMirror')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull()
  })

  it('closed from the start, it builds no editor to say it: none is handed to the app', () => {
    const onEditor = vi.fn()
    render(<Box closed={{ reason: 'Archived. It takes no new comments.' }} onEditor={onEditor} />)
    expect(screen.getByText('Archived. It takes no new comments.')).toBeTruthy()
    expect(onEditor.mock.calls.filter(([editor]) => editor !== null)).toHaveLength(0)
  })

  it('opened later, it builds its editor then, and can be written in', async () => {
    const onEditor = vi.fn()
    const { rerender } = render(<Box closed={{ reason: 'Signed out.' }} onEditor={onEditor} />)
    rerender(<Box onEditor={onEditor} />)
    expect(onEditor.mock.calls.filter(([editor]) => editor !== null)).toHaveLength(1)
    await type('Hello')
    expect(editorOf().getText()).toBe('Hello')
  })

  it('closed while something is written, and opened again, it still holds the words', async () => {
    const { rerender } = render(<Box />)
    await type('Kept through the close')
    rerender(<Box closed={{ reason: 'Signed out.' }} />)
    expect(document.querySelector('.ProseMirror')).toBeNull()
    rerender(<Box />)
    expect(editorOf().getText()).toBe('Kept through the close')
  })
})

// Leaf's "On “words”" and Ship's block note over the box, each hand-made, now the kit's (Katerina, 3 November).
describe('above the box: what the new comment will be on, with ✕', () => {
  it('draws the app’s line above the box, and its ✕ in the app’s words drops it', () => {
    const onRemove = vi.fn()
    render(<Box about={{ view: <span>On “press notes”</span>, remove: { label: 'Comment on the whole document instead', onRemove } }} />)
    const line = screen.getByText('On “press notes”')
    expect(line.compareDocumentPosition(document.querySelector('.ProseMirror')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Comment on the whole document instead' }))
    expect(onRemove).toHaveBeenCalledOnce()
  })

  it('with no remove, the line has no ✕', () => {
    render(<Box about={{ view: <span>On the paragraph</span> }} />)
    expect(screen.getByText('On the paragraph')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /instead|Remove/ })).toBeNull()
  })

  it('a closed box says only why: no line about a comment it cannot write', () => {
    render(<Box closed={{ reason: 'Archived.' }} about={{ view: <span>On the paragraph</span>, remove: { label: 'Remove', onRemove: () => {} } }} />)
    expect(screen.getByText('Archived.')).toBeTruthy()
    expect(screen.queryByText('On the paragraph')).toBeNull()
  })
})

describe('under the box: the one card, with ✕, and the live parts', () => {
  const ISSUE = 'https://app.example/item/one'
  const BLOCK = 'https://app.example/page/two#block'
  /** The app's read, by what the text names: one item gets the card; a block link is a part and leaves no card. */
  const reader = (known = () => true): BoxUnder => ({
    read: (body) => {
      const text = textOf(body)
      const item = known() && text.includes(ISSUE)
      const part = text.includes(BLOCK)
      return {
        card: item && !part ? { value: 'item-one', view: <span>Card of item one</span> } : undefined,
        parts: part ? [{ key: 'page-two', view: <span>Live part of page two</span> }] : [],
        names: [...(item ? ['item-one'] : []), ...(part ? ['page-two'] : [])],
      }
    },
  })
  const removeCard = () => act(async () => fireEvent.click(screen.getByRole('button', { name: 'Remove' })))

  it('a draft naming one item shows its card under the box, and it is sent with the words', async () => {
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box send={send} under={reader()} />)
    expect(screen.queryByText('Card of item one')).toBeNull()
    await type(`see ${ISSUE}`)
    expect(screen.getByText('Card of item one')).toBeTruthy()
    await press('Enter')
    await settle()
    expect(send.mock.calls[0][2]).toEqual({ card: 'item-one' })
    expect(screen.queryByText('Card of item one')).toBeNull()
  })

  it('✕ takes the card off, and the message is sent with none', async () => {
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box send={send} under={reader()} />)
    await type(`see ${ISSUE}`)
    await removeCard()
    expect(screen.queryByText('Card of item one')).toBeNull()
    await press('Enter')
    await settle()
    expect(send.mock.calls[0][2]).toEqual({})
  })

  it('a link taken out and put back gets its card again', async () => {
    render(<Box under={reader()} />)
    await type(`see ${ISSUE}`)
    await removeCard()
    await act(async () => {
      editorOf().commands.setContent('see')
    })
    await type(` ${ISSUE}`)
    expect(screen.getByText('Card of item one')).toBeTruthy()
  })

  it('a card the app learns of later shows when the app says its answers changed', async () => {
    let known = false
    let listener = () => {}
    const under: BoxUnder = {
      ...reader(() => known),
      changed: (l) => {
        listener = l
        return () => {}
      },
    }
    render(<Box under={under} />)
    await type(`see ${ISSUE}`)
    expect(screen.queryByText('Card of item one')).toBeNull()
    known = true
    await act(async () => listener())
    expect(screen.getByText('Card of item one')).toBeTruthy()
  })

  it('a refused send shown at once puts the words back without the card ✕ took off', async () => {
    const answer = later<SendAnswer>()
    const send = vi.fn<CommentBoxProps['send']>(() => answer.promise)
    render(<Box send={send} under={reader()} showsAtOnce />)
    await type(`see ${ISSUE}`)
    await removeCard()
    await press('Enter')
    expect(send.mock.calls[0][2]).toEqual({})
    await act(async () => answer.answer({ accepted: false, reason: 'the relay is busy' }))
    await settle()
    expect(editorOf().getText()).toBe(`see ${ISSUE}`)
    expect(screen.queryByText('Card of item one')).toBeNull()
  })

  it('a block link shows its live part under the box and no card', async () => {
    render(<Box under={reader()} />)
    await type(`see ${ISSUE} and ${BLOCK}`)
    expect(screen.getByText('Live part of page two')).toBeTruthy()
    expect(screen.queryByText('Card of item one')).toBeNull()
  })

  it('the edit box shows the card it would add and no part, and Save carries the card', async () => {
    const onSave = vi.fn<CommentBoxEdit['onSave']>(async () => ({ accepted: true }))
    const under: BoxUnder = {
      read: (body) => ({
        card: { value: 'item-one', view: <span>Card of item one</span> },
        parts: [{ key: 'page-two', view: <span>Live part of page two</span> }],
        names: textOf(body) ? ['item-one', 'page-two'] : [],
      }),
    }
    const body: JSONContent = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: `see ${ISSUE}` }] }] }
    render(<Box under={under} edit={{ body, onSave, onCancel: () => {} }} />)
    expect(screen.getByText('Card of item one')).toBeTruthy()
    expect(screen.queryByText('Live part of page two')).toBeNull()
    await press('Enter')
    expect(onSave.mock.calls[0][2]).toEqual({ card: 'item-one' })
  })
})

describe('a URL pasted over words', () => {
  const URL_ = 'https://app.example/item/one'
  const doc = (...content: JSONContent[]): JSONContent => ({ type: 'doc', content: [{ type: 'paragraph', content }] })
  const editing = (body: JSONContent) => ({ body, onSave: async (): Promise<SendAnswer> => ({ accepted: true }), onCancel: () => {} })

  /** Selects `from`–`to` (1 is the paragraph's start; 'all' selects everything) and pastes `text`, in one act so the box's
   * opening focus (a frame later) cannot collapse the selection in between. */
  async function pasteOver(from: number | 'all', to: number, text: string) {
    await act(async () => {
      const editor = editorOf()
      if (from === 'all') editor.commands.selectAll()
      else editor.commands.setTextSelection({ from, to })
      const event = { clipboardData: { getData: (type: string) => (type === 'text/plain' ? text : '') }, preventDefault: () => {} } as unknown as ClipboardEvent
      const slice = new Slice(Fragment.from(editor.state.schema.text(text)), 0, 0)
      editor.view.someProp('handlePaste', (handle) => handle(editor.view, event, slice))
    })
  }
  const runs = () =>
    ((editorOf().getJSON() as JSONContent).content?.[0].content ?? []).map((n) => {
      const link = n.marks?.find((m) => m.type === 'link')
      return link ? `link:${n.text}>${link.attrs?.href}` : `${n.type}:${n.text ?? ''}`
    })

  it('links the words, and what is typed after them is not linked', async () => {
    render(<Box edit={editing(doc({ type: 'text', text: 'see the plan now' }))} />)
    await pasteOver(5, 13, URL_)
    expect(runs()).toEqual(['text:see ', `link:the plan>${URL_}`, 'text: now'])
    await act(async () => {
      editorOf().chain().setTextSelection(13).insertContent('!').run()
    })
    expect(runs()).toEqual(['text:see ', `link:the plan>${URL_}`, 'text:! now'])
  })

  it('leaves the caret after the linked words, so the selection strip stays shut and one Enter sends (COMM-8)', async () => {
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box send={send} />)
    await type('see the plan')
    await pasteOver(5, 13, URL_)
    expect(editorOf().state.selection.empty).toBe(true)
    expect(editorOf().state.selection.from).toBe(13)
    expect(screen.queryByRole('textbox', { name: /link/i })).toBeNull()
    await press('Enter')
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('select-all over one line links all its words, without the full stop copied after the URL', async () => {
    render(<Box edit={editing(doc({ type: 'text', text: 'the plan' }))} />)
    await pasteOver('all', 0, `${URL_}.`)
    expect(runs()).toEqual([`link:the plan>${URL_}`])
  })

  it('words holding a bracket keep their words, and the URL goes in after them', async () => {
    render(<Box edit={editing(doc({ type: 'text', text: 'see [the] plan' }))} />)
    await pasteOver(5, 15, URL_)
    expect(runs()).toEqual([`text:see [the] plan ${URL_}`])
  })

  it('words across a line break keep their words, and the URL goes in after them', async () => {
    render(<Box edit={editing(doc({ type: 'text', text: 'one' }, { type: 'hardBreak' }, { type: 'text', text: 'two' }))} />)
    await pasteOver(1, 8, URL_)
    expect(runs()).toEqual(['text:one', 'hardBreak:', `text:two ${URL_}`])
  })

  it('a URL a message cannot carry on words, with a parenthesis, goes in after the words', async () => {
    render(<Box edit={editing(doc({ type: 'text', text: 'the spec' }))} />)
    await pasteOver(1, 9, 'https://wiki.example/Nostr_(protocol)')
    expect(runs()).toEqual(['text:the spec https://wiki.example/Nostr_(protocol)'])
  })
})

describe('what an app adds around the box', () => {
  const bar = () => document.querySelector('[data-composer-editor]')?.hasAttribute('data-marked')
  const URGENT = { type: 'urgentMention', attrs: { id: 'one', label: 'Person one' } }

  it('draws the bar down the text while an urgent mention is in the box, and drops it when the mention goes', async () => {
    render(<Box />)
    expect(bar()).toBe(false)
    await act(async () => {
      editorOf().chain().focus('end').insertContent([URGENT, { type: 'text', text: ' look' }]).run()
    })
    expect(bar()).toBe(true)
    await act(async () => {
      editorOf().commands.clearContent(true)
    })
    expect(bar()).toBe(false)
  })

  it("draws the bar while the app's own mark holds, in the edit box too", async () => {
    const marked = (editor: Editor) => editor.getText().includes('!!')
    const body: JSONContent = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'plain' }] }] }
    render(<Box marked={marked} edit={{ body, onSave: async () => ({ accepted: true }), onCancel: () => {} }} />)
    expect(bar()).toBe(false)
    await type(' !!')
    expect(bar()).toBe(true)
  })

  describe('readers: a mention of someone who will not read it', () => {
    const IN = 'b'.repeat(64)
    const OUT = 'c'.repeat(64)
    const mention = (pubkey: string, label: string) => ({ type: 'mention', attrs: { id: label, label, pubkey } })
    const line = () => screen.queryByText(/won't see this\./)?.textContent ?? null
    const put = async (content: JSONContent[]) =>
      act(async () => {
        editorOf().chain().focus('end').insertContent(content).run()
      })

    it("says who won't see it, still sends, and drops the line when the mention goes", async () => {
      const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
      render(<Box send={send} readers={{ name: 'Leadership', members: new Set([IN]) }} />)
      await put([mention(IN, 'Ana Duarte'), { type: 'text', text: ' and ' }])
      expect(line()).toBeNull()
      await put([mention(OUT, 'Juan Foley'), { type: 'text', text: ' look' }])
      expect(line()).toBe("Juan Foley isn't in Leadership and won't see this.")
      await press('Enter')
      expect(send).toHaveBeenCalledTimes(1)
      await act(async () => {
        editorOf().commands.clearContent(true)
      })
      expect(line()).toBeNull()
    })

    it('names several people outside once each, an urgent mention among them', async () => {
      render(<Box readers={{ name: 'Leadership', members: new Set([IN]) }} />)
      await put([mention(OUT, 'Juan Foley'), { type: 'urgentMention', attrs: { id: 'd', label: 'Eva Novak', pubkey: 'd'.repeat(64) } }, mention(OUT, 'Juan Foley')])
      expect(line()).toBe("Juan Foley and Eva Novak aren't in Leadership and won't see this.")
    })

    it('names two people of one name as two, and one with no name as Someone', async () => {
      render(<Box readers={{ name: 'Leadership', members: new Set([IN]) }} />)
      await put([mention(OUT, 'Alex'), mention('d'.repeat(64), 'Alex'), mention('e'.repeat(64), '')])
      expect(line()).toBe("Alex, Alex and Someone aren't in Leadership and won't see this.")
    })

    it('warns of nobody until the members are known, and reads the box again when they arrive', async () => {
      const { rerender } = render(<Box readers={{ name: 'Leadership' }} />)
      await put([mention(OUT, 'Juan Foley')])
      expect(line()).toBeNull()
      await act(async () => {
        rerender(<Box readers={{ name: 'Leadership', members: new Set([IN]) }} />)
      })
      expect(line()).toBe("Juan Foley isn't in Leadership and won't see this.")
    })

    it('warns in the edit box too', async () => {
      const body: JSONContent = { type: 'doc', content: [{ type: 'paragraph', content: [mention(OUT, 'Juan Foley')] }] }
      render(<Box readers={{ name: 'Leadership', members: new Set([IN]) }} edit={{ body, onSave: async () => ({ accepted: true }), onCancel: () => {} }} />)
      expect(line()).toBe("Juan Foley isn't in Leadership and won't see this.")
    })

    it('says nothing without readers: everyone reads it', async () => {
      render(<Box />)
      await put([mention(OUT, 'Juan Foley')])
      expect(line()).toBeNull()
    })
  })

  it("hands the box's editor out, so a launcher inserts into it and the words are sent; and null once it goes", async () => {
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    let handed: Editor | null = null
    const { unmount } = render(<Box send={send} onEditor={(editor) => (handed = editor)} />)
    await act(async () => {
      handed!.chain().focus('end').insertContent('from the launcher').run()
    })
    await press('Enter')
    expect(textOf(send.mock.calls[0][0])).toBe('from the launcher')
    unmount()
    expect(handed).toBeNull()
  })
})

describe('a box built ahead', () => {
  /** Runs what waits for an idle moment at once, as a page with nothing to do would. */
  function idleNow() {
    const queued: IdleRequestCallback[] = []
    window.requestIdleCallback = ((callback: IdleRequestCallback) => queued.push(callback)) as typeof window.requestIdleCallback
    return () => {
      while (queued.length) queued.shift()!({ didTimeout: false, timeRemaining: () => 50 })
    }
  }

  /** An app's own extension that counts the editors built with it. */
  function counted() {
    const built: Editor[] = []
    const extensions = [Extension.create({ name: 'appOwn', onBeforeCreate: ({ editor }) => void built.push(editor as Editor) })]
    return { built, extensions }
  }

  it("takes the editor built while the page was idle, labelled as this box, and it sends with this box's send", async () => {
    const flush = idleNow()
    const { built, extensions } = counted()
    keepCommentBoxWarm({ extensions })
    flush()
    expect(built).toHaveLength(1)
    let handed: Editor | null = null
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box send={send} extensions={extensions} onEditor={(editor) => (handed = editor)} />)
    expect(handed).toBe(built[0])
    expect(screen.getByRole('textbox', { name: 'Write' })).toBeTruthy()
    await type('ahead')
    await press('Enter')
    expect(textOf(send.mock.calls[0][0])).toBe('ahead')
    // …and the next spare is built for the next box.
    flush()
    expect(built).toHaveLength(2)
  })

  it('a box opening with a draft, or with other extensions, builds its own and leaves the spare', async () => {
    const flush = idleNow()
    const { built, extensions } = counted()
    keepCommentBoxWarm({ extensions })
    flush()
    let handed: Editor | null = null
    const kept: CommentBoxDraft = { read: () => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'kept' }] }] }), write: () => {}, clear: () => {} }
    render(<Box draft={kept} extensions={extensions} onEditor={(editor) => (handed = editor)} />)
    expect(built).toHaveLength(2)
    expect(handed).not.toBe(built[0])
    expect(editorOf().getText()).toBe('kept')
    cleanup()
    render(<Box onEditor={(editor) => (handed = editor)} />)
    expect(handed).not.toBe(built[0])
  })

  it('works again, with what was typed, after a loading page hides the box and shows it again', async () => {
    // The box lets its editor go a moment after it is hidden: that moment is this clock's.
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    try {
      let kept: JSONContent | undefined
      const draft: CommentBoxDraft = { read: () => kept, write: (body) => void (kept = body), clear: () => void (kept = undefined) }
      const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
      const loading = later<void>()
      function Loading() {
        use(loading.promise)
        return null
      }
      function Page({ more }: { more: boolean }) {
        return (
          <Suspense fallback={<p>Loading</p>}>
            <Box send={send} draft={draft} />
            {more && <Loading />}
          </Suspense>
        )
      }
      const { rerender } = render(<Page more={false} />)
      await type('typed before')
      await act(async () => rerender(<Page more />))
      expect(screen.getByText('Loading')).toBeTruthy()
      act(() => vi.advanceTimersByTime(50))
      await act(async () => {
        loading.answer()
        await loading.promise
      })
      expect(screen.queryByText('Loading')).toBeNull()
      expect(screen.queryByRole('textbox', { name: 'Write' })).not.toBeNull()
      expect(editorOf().getText()).toBe('typed before')
      await press('Enter')
      expect(textOf(send.mock.calls[0][0])).toBe('typed before')
    } finally {
      vi.useFakeTimers({ toFake: ['Date'] })
    }
  })
})

describe('a link in the box', () => {
  const ISSUE = `nostr:${encodeNaddr({ kind: 30851, pubkey: 'a'.repeat(64), identifier: 'item-one', relays: [] })}`
  const MESSAGE = `nostr:${encodeNevent({ id: 'e'.repeat(64), relays: [] })}`
  /** The app's view of a link: the kit's chip would be a link to it. */
  const View = ({ uri, editing }: ReferenceViewProps) => (
    <a href={`/o/${uri}`} data-uri={uri} data-editing={String(!!editing)}>
      Linked
    </a>
  )
  const drawn = () => [...document.querySelectorAll('[data-uri]')].map((el) => el.getAttribute('data-uri'))
  const inline = () => ((editorOf().getJSON() as JSONContent).content?.[0].content ?? []).map((n) => n.type)

  it('draws a [ pick, and a draft opening with one, as the app draws every other link in the box, being edited', async () => {
    render(<Box referenceView={View} />)
    await act(async () => {
      editorOf()
        .chain()
        .focus('end')
        .insertContent([{ type: 'captionedReference', attrs: { id: ISSUE, label: 'Item one', snippet: '', uri: ISSUE } }, { type: 'text', text: ' and ' }, { type: 'reference', attrs: { uri: MESSAGE } }])
        .run()
    })
    expect(drawn()).toEqual([ISSUE, MESSAGE])
    expect([...document.querySelectorAll('[data-editing]')].map((el) => el.getAttribute('data-editing'))).toEqual(['true', 'true'])
    // The caption's own chip is not drawn beside it.
    expect(screen.queryByText('Item one')).toBeNull()
  })

  it('never leaves the draft for a click on a link in it', async () => {
    render(<Box referenceView={View} />)
    await act(async () => {
      editorOf()
        .chain()
        .focus('end')
        .insertContent([{ type: 'captionedReference', attrs: { id: ISSUE, label: 'Item one', snippet: '', uri: ISSUE } }, { type: 'text', text: ' ' }, { type: 'reference', attrs: { uri: MESSAGE } }])
        .run()
    })
    for (const link of screen.getAllByRole('link', { name: 'Linked' })) expect(fireEvent.click(link)).toBe(false)
  })

  it('makes a pasted nostr: address of a file or a message its link at once; a person stays text', async () => {
    const PERSON = 'nostr:npub1' + 'q'.repeat(58)
    render(<Box referenceView={View} />)
    await act(async () => {
      editorOf().commands.focus('end')
      editorOf().view.pasteText(`see ${ISSUE} and ${MESSAGE} and ${PERSON}`, new Event('paste') as ClipboardEvent)
    })
    expect(drawn()).toEqual([ISSUE, MESSAGE])
    expect(inline()).toEqual(['text', 'reference', 'text', 'reference', 'text'])
    expect(editorOf().getText()).toContain(PERSON)
  })

  it('gives a [ row the icon of the kind its address names when the app gives none', async () => {
    const sections: ReferenceSection[] = [{ label: 'Files', items: [{ id: 'one', label: 'Item one', snippet: '', uri: ISSUE }] }]
    render(<Box references={() => sections} />)
    await type(' [')
    const row = within(screen.getByRole('listbox')).getByRole('option')
    expect(row.querySelector('svg')?.getAttribute('class')).toContain('tabler-icon-list-details')
    await press('Escape')
  })
})

describe('a long draft', () => {
  const said: JSONContent = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Said before' }] }] }

  it('scrolls in the package’s ScrollArea, capped at half the window, in the send box and the edit box — not with the browser’s bar', () => {
    for (const props of [{}, { edit: { body: said, onSave: async () => ({ accepted: true as const }), onCancel: () => {} } }]) {
      const { unmount } = render(<Box {...props} />)
      const text = document.querySelector('.ProseMirror') as HTMLElement
      // The text itself never scrolls: that is the browser's bar (Katerina, 21 Oct).
      expect(text.className).not.toMatch(/(^|\s)overflow(-[xy])?-(auto|scroll)(\s|$)/)
      expect(text.className).not.toContain('max-h-')
      // ScrollArea's viewport (its overscroll rule is its mark) holds the text, with the cap.
      const viewport = text.parentElement?.closest('[class*="overscroll-y-contain"]') as HTMLElement | null
      expect(viewport).not.toBeNull()
      expect(viewport!.className.split(' ')).toContain('max-h-[50vh]')
      // The region reaches into the box's right padding and its content gives it back: the bar at the box's edge, the text where it was.
      expect(viewport!.parentElement!.className.split(' ')).toContain('-mr-3')
      expect((viewport!.firstElementChild as HTMLElement).className.split(' ')).toContain('pr-3')
      expect(viewport!.closest('[data-composer-editor]')).not.toBeNull()
      unmount()
    }
  })
})

/** Types as a keyboard does: each character goes through the box's typing rules, as `type` (an insert) does not. */
async function keys(text: string) {
  for (const ch of text) {
    await act(async () => {
      const { view } = editorOf()
      const { from, to } = view.state.selection
      const handled = view.someProp('handleTextInput', (handle) => handle(view, from, to, ch, () => view.state.tr.insertText(ch, from, to)))
      if (!handled) view.dispatch(view.state.tr.insertText(ch, from, to))
    })
  }
}

describe('the box draws only what a message can hold (PEE-83)', () => {
  const box = () => document.querySelector('.ProseMirror')!

  it.each([
    ['---', 'hr'],
    ['___ ', 'hr'],
    ['### small', 'h3'],
    ['~~gone~~ ', 's'],
  ])('%j stays the characters typed, in the box and in what is sent', async (typed, drawn) => {
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box send={send} />)
    await keys(typed)
    expect(box().querySelector(`${drawn}, h1, h2`)).toBeNull()
    expect(editorOf().getText()).toBe(typed)
    await press('Enter')
    expect(send).toHaveBeenCalledTimes(1)
    const sent = send.mock.calls[0][0]
    expect(sent.content!.map((block) => block.type)).toEqual(['paragraph'])
    expect(textOf(sent)).toBe(typed)
    expect(JSON.stringify(sent)).not.toContain('strike')
  })

  it('still draws the two headings a message has', async () => {
    render(<Box />)
    await keys('# big')
    expect(box().querySelector('h1')?.textContent).toBe('big')
    cleanup()
    render(<Box />)
    await keys('## smaller')
    expect(box().querySelector('h2')?.textContent).toBe('smaller')
  })

  it('a heading or a list chosen on the empty line takes the placeholder away, and Send stays off (PEE-120)', async () => {
    for (const typed of ['# ', '## ', '- ']) {
      render(<Box />)
      expect(screen.getByText('Write…')).toBeTruthy()
      await keys(typed)
      expect(box().querySelector('h1, h2, ul')).not.toBeNull()
      expect(screen.queryByText('Write…')).toBeNull()
      expect((screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement).disabled).toBe(true)
      cleanup()
    }
  })

  it('a pasted divider, deep heading and struck words come in as their words', async () => {
    render(<Box />)
    await act(async () => {
      // jsdom has no ClipboardEvent for the view to make: it is given the event.
      editorOf().view.pasteHTML('<p>one</p><hr><h4>two</h4><p><s>three</s></p>', new Event('paste') as ClipboardEvent)
    })
    expect(box().querySelector('hr, h4, s')).toBeNull()
    expect(editorOf().getText({ blockSeparator: ' ' }).replace(/\s+/g, ' ').trim()).toBe('one two three')
  })

  it('a draft an earlier box kept with a divider, a deep heading and struck words opens with every word', async () => {
    const kept: JSONContent = {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'before' }] },
        { type: 'horizontalRule' },
        { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'small' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'gone', marks: [{ type: 'strike' }, { type: 'bold' }] }] },
      ],
    }
    const draft: CommentBoxDraft = { read: () => kept, write: () => {}, clear: () => {} }
    render(<Box draft={draft} />)
    expect(box().querySelector('hr, h3, s')).toBeNull()
    expect(editorOf().getText({ blockSeparator: '|' })).toBe('before|---|### small|gone')
    expect(box().querySelector('strong')?.textContent).toBe('gone')
  })
})

/**
 * A top row, Send in words, and a titled first line: a box that writes an entry with a title, whose kind is picked in
 * the box and that lands under it rather than up in a thread.
 */
describe('a top row, Send in words, a titled first line', () => {
  /** A box that shows its top row once it is focused, as an app keeps a box to one line until it is used. */
  function RowOnFocus() {
    const [open, setOpen] = useState(false)
    return (
      <div onFocus={() => setOpen(true)}>
        <Box top={open ? <span>Row</span> : undefined} />
      </div>
    )
  }

  it('a top row that comes as the box is focused leaves the caret in the box', async () => {
    render(<RowOnFocus />)
    const text = document.querySelector('.ProseMirror') as HTMLElement
    await act(async () => {
      text.focus()
    })
    expect(screen.getByText('Row')).toBeTruthy()
    expect(document.activeElement).toBe(text)
  })

  it('Send in words: the button says them, is off while the box is empty, and sends; the arrow is gone', async () => {
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box sendLabel="Post" send={send} />)
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull()
    const post = screen.getByRole('button', { name: 'Post' }) as HTMLButtonElement
    expect(post.disabled).toBe(true)
    await type('Hello there')
    expect(post.disabled).toBe(false)
    await act(async () => {
      fireEvent.mouseDown(post)
    })
    expect(send).toHaveBeenCalledTimes(1)
    expect(textOf(send.mock.calls[0][0])).toBe('Hello there')
  })

  const TITLED = { title: 'Title', text: 'Add details (optional)' }
  const lines = () => Array.from(document.querySelectorAll('.ProseMirror > p'))
  const saying = () => lines().map((line) => line.getAttribute('data-placeholder'))

  it('titled: two lines from the start, each saying what it is for, in place of the placeholder; empty, it sends nothing', async () => {
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box titled={TITLED} send={send} />)
    await settle()
    expect(saying()).toEqual(['Title', 'Add details (optional)'])
    expect(screen.queryByText('Write…')).toBeNull()
    await press('Enter')
    expect(send).not.toHaveBeenCalled()
  })

  it('titled: a written line stops saying it; the title and the text go out as two lines, and both lines come back empty', async () => {
    const send = vi.fn<CommentBoxProps['send']>(async () => ({ accepted: true }))
    render(<Box titled={TITLED} send={send} />)
    await settle()
    await act(async () => {
      editorOf().chain().focus('start').insertContent('Heading').run()
    })
    expect(saying()).toEqual([null, 'Add details (optional)'])
    await type('Under it')
    expect(lines().map((line) => line.textContent)).toEqual(['Heading', 'Under it'])
    await press('Enter')
    await settle()
    expect(send).toHaveBeenCalledTimes(1)
    expect((send.mock.calls[0][0].content ?? []).map(textOf)).toEqual(['Heading', 'Under it'])
    expect(saying()).toEqual(['Title', 'Add details (optional)'])
  })

  it('titled off in an empty box: one line again, with the placeholder', async () => {
    const { rerender } = render(<Box titled={TITLED} />)
    await settle()
    expect(lines()).toHaveLength(2)
    rerender(<Box />)
    await settle()
    expect(lines()).toHaveLength(1)
    expect(screen.getByText('Write…')).toBeTruthy()
  })
})
