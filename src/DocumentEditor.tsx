import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
// @estiva-escape(estiva/no-hand-rolled-behaviour): "Your version" is drawn into the text, in the slot ProseMirror's decoration places at its block's end; nothing floats, so no Base UI part has it.
import { createPortal } from 'react-dom'
import type { AnyExtension } from '@tiptap/core'
import { TextSelection } from '@tiptap/pm/state'
import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from '@tiptap/react'
import { TableKit } from '@tiptap/extension-table'
import { IconCheck, IconCopy, IconMessagePlus } from '@tabler/icons-react'
import { ASKED_BLOCK_CLASSES, AskedBlocks, blockAt, setAskedBlocks, type AskedSlot } from './AskedBlocks'
import type { HandleBlock } from './BlockHandle'
import { AttachmentNode, BlockId, Callout, Checklist, ReferenceNode, UnknownBlock, isChecklistTick, type AttachmentViewProps, type ReferenceViewProps } from './BlockNodes'
import { Button } from './Button'
import { Card } from './Card'
import { onlyPlainLines } from './commentBoxFrame'
import { cn } from './cn'
import { CodeBlockColours } from './CodeBlockColours'
import { CommentHighlights, PassageMarks, anchorOfSelection, type SelectionAnchor } from './CommentHighlights'
import { PersonReference, ReferenceTrigger, SlashCommands, formatSection, typeTrigger, type MentionPerson, type ReferenceSection, type SlashCommand, type SlashSection } from './ComposerTriggers'
import { EditorBlockHandle, blockDropCursor } from './EditorBlockHandle'
import { EditorTableControls } from './EditorTableControls'
import { FieldLine } from './Field'
import { FilePicker } from './FilePicker'
import { LinkChips, type LinkChipsOptions } from './LinkChips'
import { BareLinks, DocumentKit, LINK_MARK_ATTRIBUTES, PasteOverWords } from './links'
import { PastedImages } from './PastedImages'
import { PastedMarkdown } from './PastedMarkdown'
import { LinkPlaces } from './LinkPlaces'
import { EDITOR_SELECTION_CLASSES } from './looks'
import { ReferenceMenu, ReferenceMenuView, isReferenceMenuOpen } from './ReferenceMenu'
import { richTextClassName } from './RichText'
import { SectionLabel } from './SectionLabel'
import { KeptSelection, SelectionToolbar, type SelectionAction } from './SelectionToolbar'
import { isSuggestionOpen } from './suggestionPopup'

/**
 * How the app's saved text and the editor's document turn into each other. The
 * package speaks only the editor's document; the translation is
 * `@estiva-app/protocol`'s, which the package does not depend on (the record
 * below):
 *
 *     { read: (value, format) => toEditorDocument(documentForEditing(value, format), { links: true }),
 *       write: (doc) => publishableFromEditor(doc) }
 */
export interface DocumentCodec {
  /** The saved text, in its format, as the editor's document. */
  read: (value: string, format: string) => JSONContent
  /** The editor's document as the text to save, and the format it is in. */
  write: (doc: JSONContent) => { value: string; contentFormat?: string }
}

/**
 * Where text typed when the sign-in ends is kept through the passkey trip, and
 * put back, unsaved, after it. The app's own store, by key.
 */
export interface HeldTyping {
  /** What is held for `key` from the last ending, or `undefined`. */
  text: (key: string) => string | undefined
  /** Forget what is held for `key`: it was saved. */
  release: (key: string) => void
  /** While the editor is open, let an ending read its unsaved text. Returns what stops that, as the editor closes. */
  register: (key: string, read: () => string | undefined) => () => void
  /** Whether the sign-in has ended: nothing is saved then, and the text is held instead. */
  ended: () => boolean
  /**
   * Where a text not yet answered as saved is kept as you type, for a page that closes, reloads, crashes or goes to
   * another address before the save went out: the editor opens on it again and saves it. Without it those words are lost.
   */
  kept?: {
    read: (key: string) => KeptTyping | undefined
    /** Called a moment after you type, as a save starts and as the page goes, so it must be done when it returns. */
    keep: (key: string, text: KeptTyping) => void
    release: (key: string) => void
  }
}

/** A text not yet saved, and the saved text it was edited from, which its save must follow. */
export interface KeptTyping {
  /** The editor's own document, as JSON. */
  doc: string
  from: string
}

/** What `[` lists, and how. Without it `[` is a bracket. */
export interface DocumentReferences {
  /** The sections for what was typed after `[`, already narrowed and in the app's order. */
  sections: (query: string) => readonly ReferenceSection[]
  /** Called with a listener while the list is open; call it when `sections` would answer differently (a search landed). */
  subscribe?: (listener: () => void) => () => void
  /** Names the list. */
  ariaLabel: string
  /** The heading of rows that bring no section of their own. */
  sectionLabel: string
  /** A row's 16px icon, unless the row brings its own. Default none. */
  icon?: ReactNode
}

/** Whom `@` offers. Without it `@` is an at sign. */
export interface DocumentMentions {
  /** Everyone `@` can offer, asked as the query changes. */
  people: () => readonly MentionPerson[]
  /** The `nostr:npub…` a person is written as; `null` for someone without one, who is not offered. */
  uriOf: (person: MentionPerson) => string | null
}

export interface DocumentEditorProps {
  /** The saved text. A new value while the editor is open is somebody else's save, or your own coming back. */
  value: string
  /** The format `value` is in, handed to `codec.read`. */
  format: string
  codec: DocumentCodec
  /**
   * Save. Called when you leave, never while typing, with the text, its format,
   * and the saved text this edit started from — so the app can tell whom the
   * save names anew. Answer whether it was saved, or, when someone changed a
   * block you changed too, what asks ({@link DocumentAsks}). Not saved for a
   * reason the person can act on, answer that sentence instead of `false`
   * ("Server busy. Try again in a moment."): the editor says it under the text
   * and adds "Your text is still here.", as every app's line ends. `false`
   * says "Could not save. Your text is still here."
   */
  onCommit: (value: string, contentFormat: string | undefined, editedFrom: string) => Promise<DocumentCommitAnswer> | DocumentCommitAnswer
  /**
   * Your saves are merged with someone else's (the app merges them by blocks):
   * a newer save arriving while you are in the editor waits with no line, and
   * leaving saves yours merged onto it. Without it, the line with Load it.
   */
  merges?: boolean
  /** The editor's accessible name. */
  label: string
  /** Muted words over an empty editor. */
  placeholder?: ReactNode
  /** For reading: nothing is typed or saved; chips open, and comments on a selection work when on. */
  readOnly?: boolean
  /** Who saved the text last, when it was not you: named in "… saved a newer version". */
  changedBy?: { name: string } | null
  /**
   * A save refused after the editor closed, with nothing left on screen to say it. Closed while blocks ask, it is
   * handed the text with your version of each, in the saved format, for the app to keep.
   */
  onLeftUnsaved?: (unsaved?: string) => void
  /** Where text typed when the sign-in ends is held, under `holdKey`. */
  hold?: HeldTyping
  holdKey?: string
  /** `[` and `/` → File. */
  references?: DocumentReferences
  /** `@` and `/` → Mention. */
  mentions?: DocumentMentions
  /** A pasted app URL drawn as the chip of what it names (`LinkChips`). */
  linkChips?: LinkChipsOptions
  /** `/` → Upload, and a pasted picture: upload one file and answer the attachment's attributes (its `imeta` fields). */
  upload?: (file: File) => Promise<Record<string, unknown>>
  /** Plain text pasted as the blocks it spells: the app's reader of markdown, as the editor's document. */
  readMarkdown?: (text: string) => JSONContent | undefined
  /** `/` → Table. Default on. */
  table?: boolean
  /** Comment on what is selected: the selection strip's Comment, and the comment highlights. Without it, neither. */
  onCommentOnSelection?: (anchor: SelectionAnchor) => void
  /** The app's own buttons in the selection strip, after Comment ("Mark as…"); each reads the selection itself. */
  selectionActions?: readonly SelectionAction[]
  /** The app's rows in a block's handle menu, after the editing ones: Copy link, Comment. */
  blockRows?: (block: HandleBlock) => ReactNode
  /**
   * Draws a link: the app's own, which resolves what it names — its chip, its
   * row or its card in the row's place, as `place` says (§13.3).
   */
  referenceView?: ComponentType<ReferenceViewProps>
  /** Draws a placed file: the app's own card. */
  attachmentView?: ComponentType<AttachmentViewProps>
  /** Around everything the editor draws: the app's providers, which may read the editor. */
  wrap?: (children: ReactNode, editor: Editor | null) => ReactNode
  /** The editor, once it is there, and `null` as it goes. */
  onEditor?: (editor: Editor | null) => void
  /** More of the app's own extensions. */
  extensions?: readonly AnyExtension[]
}

/**
 * A save refused because someone changed a block you changed too, merged as far
 * as it goes. Nothing of yours is saved until every block that asks is chosen.
 */
export interface DocumentAsks {
  /** The text to hold now, unsaved: theirs, with every change of yours that did not clash in it, and their words in each block that asks. */
  value: string
  /** Their saved text, which `value` follows: the next save's `editedFrom`. */
  theirs: string
  /** Your text as you saved it: "Your version" of each block is read from it. */
  mine: string
  /** The ids of the blocks that ask: changed by both, or changed by one and deleted by the other. None when nothing asks and the text is simply `value` now, as when the save had gone through before. */
  blocks: readonly string[]
  /** The text changed since this page was opened, and the app could not merge it: said above the text. */
  sinceOpened?: boolean
}

/** What a save answers: saved, not saved, the sentence saying why not, or the blocks that ask. */
export type DocumentCommitAnswer = boolean | string | DocumentAsks

/** What every refused save's line ends with: the text stays in the editor. */
const KEPT = 'Your text is still here.'

/** The line under the text when a save gave no reason of its own. */
const NOT_SAVED = `Could not save. ${KEPT}`

/**
 * How long words typed wait to be kept. Not only as the page goes: a browser leaving for another site runs the old
 * page's last code after the new page is up, for half a second at most, and a slow machine never gets to it.
 */
const KEEP_MS = 400

/** The app's reason, ended the same way in every app; a reason that already says it is kept as it is. */
const refusedLine = (reason: string) => (reason.endsWith(KEPT) ? reason : `${reason} ${KEPT}`)

const isAsks = (answer: DocumentCommitAnswer): answer is DocumentAsks => typeof answer === 'object' && answer !== null

/** The node of the block with this id in a document of the editor's, or `null` when it holds none. */
function blockOf(doc: JSONContent, id: string): JSONContent | null {
  if (doc.attrs?.blockId === id) return doc
  for (const child of doc.content ?? []) {
    const found = blockOf(child, id)
    if (found) return found
  }
  return null
}

/** The words of a block of the editor's document, as "Your version" shows them: a line per block inside it (a list's items). */
const wordsOf = (node: JSONContent): string => {
  const children = node.content ?? []
  const inline = children.every((child) => child.text !== undefined || !child.content)
  return (node.text ?? '') + children.map(wordsOf).join(inline ? '' : '\n')
}

/** A document with each of these blocks as `from` has it, or taken out where `from` has none: your text with your version of each block that asks. */
function withBlocksFrom(doc: JSONContent, ids: readonly string[], from: JSONContent): JSONContent {
  if (!doc.content) return doc
  return {
    ...doc,
    content: doc.content.flatMap((child) => {
      const id = child.attrs?.blockId as string | undefined
      if (id && ids.includes(id)) return blockOf(from, id) ?? []
      return [withBlocksFrom(child, ids, from)]
    }),
  }
}

/** The top-level blocks `to` has changed, added or taken out since `from`. */
function blocksChanged(from: JSONContent, to: JSONContent): string[] {
  if (from === to) return []
  const before = new Map((from.content ?? []).map((child) => [child.attrs?.blockId as string | undefined, JSON.stringify(child)]))
  const after = new Set<string>()
  const changed: string[] = []
  for (const child of to.content ?? []) {
    const id = child.attrs?.blockId as string | undefined
    if (!id) continue
    after.add(id)
    if (before.get(id) !== JSON.stringify(child)) changed.push(id)
  }
  for (const id of before.keys()) if (id && !after.has(id)) changed.push(id)
  return changed
}

/**
 * The merge with these blocks as you typed them since the save went: changed in place, taken out where you took them
 * out, and a new one after the nearest block before it in your text that the merge still holds.
 */
function withTypedSince(merged: JSONContent, typedNow: JSONContent, ids: readonly string[]): JSONContent {
  if (ids.length === 0) return merged
  const yours = typedNow.content ?? []
  const content = (merged.content ?? []).flatMap((child) => {
    const id = child.attrs?.blockId as string | undefined
    return id && ids.includes(id) ? (yours.find((block) => block.attrs?.blockId === id) ?? []) : [child]
  })
  yours.forEach((block, i) => {
    const id = block.attrs?.blockId as string | undefined
    if (!id || !ids.includes(id) || content.some((child) => child.attrs?.blockId === id)) return
    let at = 0
    for (let j = i - 1; j >= 0 && at === 0; j--) {
      const before = yours[j].attrs?.blockId as string | undefined
      at = content.findIndex((child) => child.attrs?.blockId === before) + 1
    }
    content.splice(at, 0, block)
  })
  return { ...merged, content }
}

/** Whose version of a block that asks is chosen. */
type Side = 'mine' | 'theirs'

/** What the editor holds while blocks ask. */
interface Asking {
  blocks: readonly string[]
  mine: JSONContent
  theirs: JSONContent
  sinceOpened: boolean
}

/**
 * Your version, beside the block you both changed. Use mine puts yours in its place; Copy puts yours on the clipboard
 * and keeps it here, so you can paste it and still choose; Dismiss keeps theirs. None of them takes focus from the text.
 */
function YourVersion({ words, onUseMine, onDismiss }: { words: string; onUseMine: () => void; onDismiss: () => void }) {
  const [copied, setCopied] = useState(false)
  const keep = (event: { preventDefault: () => void }) => event.preventDefault()
  return (
    <Card fill="inset" className="flex flex-col gap-2 p-3" data-your-version="">
      <SectionLabel>Your version</SectionLabel>
      <p className="whitespace-pre-wrap text-body-2 text-text-primary">{words}</p>
      <div className="flex flex-wrap items-center gap-1">
        <Button variant="outlined" size="small" onMouseDown={keep} onClick={onUseMine}>
          Use mine
        </Button>
        <Button
          variant="muted"
          size="small"
          leadingIcon={copied ? <IconCheck size={14} stroke={1.5} /> : <IconCopy size={14} stroke={1.5} />}
          onMouseDown={keep}
          onClick={() => {
            void navigator.clipboard?.writeText(words).catch(() => undefined)
            setCopied(true)
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button variant="muted" size="small" onMouseDown={keep} onClick={onDismiss}>
          Dismiss
        </Button>
      </div>
    </Card>
  )
}

/** The editor's own document held for this place when the sign-in ended, block ids and all; `null` when none. */
function heldDocument(hold: HeldTyping | undefined, key: string | undefined): JSONContent | null {
  return asDocument(hold && key ? hold.text(key) : undefined)
}

function asDocument(text: string | undefined): JSONContent | null {
  if (!text) return null
  try {
    const doc = JSON.parse(text) as JSONContent
    return doc?.type === 'doc' ? doc : null
  } catch {
    return null
  }
}

/**
 * One document's text as one surface that is always an editor — Leaf's page,
 * Ship's description and Peek's panel, which each had their own until this.
 * Every app's document can do the same things, wherever it is written.
 *
 * - **Saves when you leave:** on blur, on unmount and on a checklist tick.
 *   Never while typing. Escape leaves and keeps the text. A refused save keeps
 *   the text and says so; one refused after the editor closed goes to
 *   `onLeftUnsaved`.
 * - **Someone else's save arrives** while you are not in it: it is loaded.
 *   While you are in it, it waits, and a line says who saved a newer version,
 *   with "Load it"; leaving with a change saves yours over it — the later save
 *   wins (Miky, LEAF-3's kickoff and 13 October). Your own save coming back is
 *   never mistaken for someone else's. With `merges`, no line: leaving merges
 *   yours onto theirs.
 * - **A block you both changed asks** (`onCommit` answers {@link DocumentAsks}):
 *   their words are in the text, marked at the block's edge, and yours sit
 *   beside it with Use mine, Copy and Dismiss. Nothing is saved until every
 *   block is chosen; the last choice saves. Leaving before that saves nothing
 *   and goes to `onLeftUnsaved`.
 * - **The sign-in ending** holds what was typed (`hold`), and the editor opens
 *   with it, unsaved, after the passkey tap.
 * - **The page closing** before the text is saved, with the caret in it or a
 *   save still out, keeps the words (`hold.kept`); the editor opens with them
 *   and saves them, as edited from the text you had.
 *
 * why: https://github.com/estiva-app/estiva-docs/blob/main/decisions/every-app-edits-a-document-with-one-shared-editor.md
 * why: https://github.com/estiva-app/estiva-docs/blob/main/decisions/the-block-editor-kit-lives-in-protocol-and-ui.md
 * why: https://github.com/estiva-app/estiva-docs/blob/main/decisions/merging-two-changes-to-one-text-never-loses-words.md
 */
export function DocumentEditor({
  value,
  format,
  codec,
  onCommit,
  merges = false,
  label,
  placeholder,
  readOnly = false,
  changedBy = null,
  onLeftUnsaved,
  hold,
  holdKey,
  references,
  mentions,
  linkChips,
  upload,
  readMarkdown,
  table = true,
  onCommentOnSelection,
  selectionActions,
  blockRows,
  referenceView,
  attachmentView,
  wrap,
  onEditor,
  extensions = [],
}: DocumentEditorProps) {
  // The line a refused save says under the text, or null.
  const [failed, setFailed] = useState<string | null>(null)
  const [focused, setFocused] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  // The latest props, for the editor's callbacks, which are made once.
  const latest = useRef({ value, format, codec, hold, references, mentions, upload, readMarkdown, onLeftUnsaved })
  useEffect(() => {
    latest.current = { value, format, codec, hold, references, mentions, upload, readMarkdown, onLeftUnsaved }
  })
  const ended = () => latest.current.hold?.ended() ?? false
  // What was typed here when the sign-in last ended, back after the passkey tap and not yet saved.
  // Not when it is what the value already holds (a save out as the sign-in ended went through), or nothing would
  // ever take later changes: only a save clears `restored`, and a save of what is saved sends nothing.
  const [held] = useState(() => {
    const doc = heldDocument(hold, holdKey)
    // A held document the codec cannot write (another version's, or cut short) is not text anyone can keep.
    try {
      return doc && codec.write(doc).value !== value ? doc : null
    } catch {
      return null
    }
  })
  // What was typed here when the page last closed, before it was saved (LFB-31). What was held through a passkey trip is
  // the later of the two. Nothing is put back into a text that is read only.
  // Read once: what another tab keeps later is not this editor's to let go of.
  const [lastClose] = useState(() => (readOnly || !holdKey ? undefined : hold?.kept?.read(holdKey)))
  const [kept] = useState(() => {
    const doc = held ? null : asDocument(lastClose?.doc)
    try {
      return lastClose && doc && codec.write(doc).value !== value ? { doc, from: lastClose.from } : null
    } catch {
      return null
    }
  })
  // Whether the app keeps a text of this editor's: one left by the last close counts, whatever came of it.
  const keeping = useRef(lastClose !== undefined)
  // The kept text as it would be saved. Unknown for one left by the last close.
  const keptValue = useRef<string>(undefined)
  const letGo = useRef(() => {
    if (!keeping.current || !holdKey) return
    keeping.current = false
    latest.current.hold?.kept?.release(holdKey)
  })
  /** Keep `doc` until it is saved; a text with nothing unsaved in it is let go of. */
  const keep = useRef((doc: JSONContent) => {
    const { codec: words, hold: store } = latest.current
    if (!store?.kept || !holdKey) return
    const { value: written } = words.write(doc)
    if (written === saved.current) return letGo.current()
    keeping.current = true
    keptValue.current = written
    store.kept.keep(holdKey, { doc: JSON.stringify(doc), from: saved.current })
  })
  /*
    The text the editor holds as saved or loaded. A value that differs is
    someone else's save: loaded at once while you are not in it, waiting with a
    line while you are. `saved` is the same, for the editor's callbacks.
  */
  const [base, setBase] = useState(kept?.from ?? value)
  const saved = useRef(base)
  // The value your own save replaced: until your save comes back, the value still holds it, and it is not someone else's.
  const [superseded, setSuperseded] = useState<string | null>(null)
  // Every text your own saves wrote since someone else's last loaded: an echo of an earlier one can arrive after a later save.
  const own = useRef(new Set<string>())
  // A save out: nothing is loaded over the text it carries until it is answered.
  const [saving, setSaving] = useState(false)
  const committing = useRef(false)
  // Until it is saved it is your unsaved text: someone else's save waits behind it, as behind a refused one.
  const [restored, setRestored] = useState(held !== null || kept !== null)
  // The text as last typed. Saving on the way out reads this, not the editor, which may already be torn down.
  const typed = useRef<JSONContent | null>(held ?? kept?.doc ?? null)
  const again = useRef(false)
  const left = useRef(false)
  /*
    True from the moment the file dialog is asked for until the window has focus
    again: the dialog takes focus, and that blur must not save and leave.
  */
  const picking = useRef(false)
  const picker = useRef<HTMLInputElement>(null)
  // Blocks a refused save asks about: nothing is saved until each is chosen. The ref is for the callbacks.
  const [asking, setAsking] = useState<Asking | null>(null)
  const askingNow = useRef<Asking | null>(null)
  const ask = (next: Asking | null) => {
    askingNow.current = next
    setAsking(next)
  }
  // While blocks ask, what is lost if the text goes now: the text with your version of each. Otherwise `null`.
  const asked = (): JSONContent | null => {
    const now = askingNow.current
    return now && typed.current ? withBlocksFrom(typed.current, now.blocks, now.mine) : null
  }
  // The editor, for the callbacks made before it is.
  const current = useRef<Editor | null>(null)
  // Where each asking block's "Your version" is drawn: elements the editor's decorations place beside and under the block.
  const slots = useRef(new Map<string, HTMLElement>())
  const slotOf = useCallback((id: string, where: AskedSlot) => {
    const key = `${id} ${where}`
    let slot = slots.current.get(key)
    if (!slot) {
      slot = document.createElement('span')
      slot.className = ASKED_BLOCK_CLASSES[where]
      slot.contentEditable = 'false'
      slots.current.set(key, slot)
    }
    return slot
  }, [])

  /*
    The save asked: theirs is the saved text now, and the editor holds the
    merge, unsaved, with their words in each block that asks. A value still
    holding what this save replaced is not someone else's. `sent` is the text
    that save carried: what was typed since is kept, in the merge or as your
    version of a block that asks, and a block they changed too asks as well.
  */
  const askAbout = (answer: DocumentAsks, replaced: string, sent: JSONContent) => {
    const { codec: words, format: written } = latest.current
    // Both read back through the codec, so they compare with what the app answers.
    const asRead = (doc: JSONContent) => words.read(words.write(doc).value, written)
    const before = asRead(sent)
    const now = typed.current && typed.current !== sent ? asRead(typed.current) : before
    const since = blocksChanged(before, now)
    const mine = withBlocksFrom(words.read(answer.mine, written), since, now)
    const value = words.read(answer.value, written)
    const theirsToo = (id: string) => !!blockOf(before, id) && JSON.stringify(blockOf(value, id)) !== JSON.stringify(blockOf(before, id))
    const asks = [...answer.blocks, ...since.filter((id) => !answer.blocks.includes(id) && theirsToo(id))]
    // A block that asks must be in the text to be chosen: one they deleted that you changed is held as yours, at the end.
    const missing = asks.flatMap((id) => (blockOf(value, id) ? [] : (blockOf(mine, id) ?? [])))
    const merged = missing.length ? { ...value, content: [...(value.content ?? []), ...missing] } : value
    const held = withTypedSince(merged, now, since.filter((id) => !asks.includes(id)))
    const blocks = asks.filter((id) => blockOf(held, id))
    saved.current = answer.theirs
    shown.current = answer.theirs
    setSuperseded(replaced)
    setBase(answer.theirs)
    const editor = current.current
    if (editor && !editor.isDestroyed) editor.commands.setContent(held, { emitUpdate: false })
    typed.current = held
    ask(blocks.length ? { blocks, mine, theirs: words.read(answer.theirs, written), sinceOpened: !!answer.sinceOpened } : null)
  }

  const save = useCallback(
    async (doc: JSONContent | null) => {
      // Read only: a box ticked in a node view is not a save. After an ending the text is held, and a save would be refused.
      if (!doc || readOnly || ended()) return
      // Blocks ask: nothing of yours is saved until each is chosen.
      if (askingNow.current) return
      // A change made while a save is out goes next, not nowhere.
      if (committing.current) {
        again.current = true
        return
      }
      const next = latest.current.codec.write(doc)
      if (next.value === saved.current) return letGo.current()
      // Until it is answered, the page can close on it.
      keep.current(doc)
      committing.current = true
      setSaving(true)
      // The later save wins: whatever the value holds as you save is replaced by yours.
      const replaced = latest.current.value
      const editedFrom = saved.current
      try {
        const answer = await onCommit(next.value, next.contentFormat, editedFrom)
        if (isAsks(answer)) {
          // Closed meanwhile: there is no text left to choose in, and nothing was saved. The app keeps what was sent.
          if (left.current) {
            if (!ended() && answer.blocks.length > 0) latest.current.onLeftUnsaved?.(next.value)
          } else {
            askAbout(answer, replaced, doc)
            setFailed(null)
            // Nothing asks, and nothing of yours is left unsaved.
            if (!askingNow.current && typed.current && latest.current.codec.write(typed.current).value === saved.current) {
              setRestored(false)
              letGo.current()
            }
          }
          return
        }
        const ok = answer === true
        if (ok) {
          // The editor already shows it, and may hold more typed since: `shown` keeps the effect below from setting it.
          saved.current = next.value
          shown.current = next.value
          own.current.add(next.value)
          setSuperseded(replaced)
          setBase(next.value)
          setRestored(false)
          // A save out as the sign-in ended: what was held then may hold more than this, typed since.
          const store = latest.current.hold
          if (store && holdKey && !store.ended()) store.release(holdKey)
          // What was typed while it was out is not in it, and stays kept: a page read only since does not keep it again.
          if (keptValue.current === undefined || keptValue.current === next.value) letGo.current()
          if (!left.current) keepSoon.current()
        }
        if (left.current) {
          // Refused because the sign-in ended: the text is held for after the tap, not lost.
          if (!ok && !ended()) latest.current.onLeftUnsaved?.()
        } else setFailed(ok ? null : typeof answer === 'string' && answer ? refusedLine(answer) : NOT_SAVED)
      } catch {
        // A save that throws is a refusal: the text stays, and says so.
        if (left.current) {
          if (!ended()) latest.current.onLeftUnsaved?.()
        } else setFailed(NOT_SAVED)
      } finally {
        committing.current = false
        setSaving(false)
        if (again.current && !askingNow.current) {
          again.current = false
          // After an ending it is held for after the tap, and a save would only be refused. Only a change: leaving
          // while a blur's save is out asks again for the same text, and a refused one would be sent and said twice.
          const waiting = typed.current
          if (!ended() && waiting && latest.current.codec.write(waiting).value !== next.value) void latestSave.current(waiting)
        }
      }
    },
    [onCommit, holdKey, readOnly],
  )

  // While open, an ending reads the unsaved text. Keyed on the key and on there being a store, not on the store object:
  // a new `hold` each render must not unregister, since the app's unregister forgets what was held unless an ending is under way.
  const holds = !!hold
  useEffect(() => {
    const store = latest.current.hold
    if (!holds || !store || !holdKey) return
    return store.register(holdKey, () => {
      // While blocks ask, your version of each is held: the ask itself does not outlive the passkey trip.
      const doc = asked() ?? typed.current
      return doc && latest.current.codec.write(doc).value !== saved.current ? JSON.stringify(doc) : undefined
    })
  }, [holdKey, holds])

  // The latest `save`, for the editor's `onBlur` (made once) and the unmount below.
  const latestSave = useRef(save)
  useEffect(() => {
    latestSave.current = save
  }, [save])
  // Words left by the last close are saved as the editor opens: leaving is what saves a text. Where a save does not merge,
  // and someone saved since, they wait with the line that says so, and you choose.
  useEffect(() => {
    if (kept && (merges || kept.from === latest.current.value)) void latestSave.current(kept.doc)
    // The text already holds them: that save went through, unheard.
    else if (!kept && !held) letGo.current()
    // Once, for what the editor opened with.
  }, [])
  // The page going: the save starts at once, and the words are kept in case it does not land. `pagehide` alone is too late
  // to start one. After the other listeners: the save is not itself a reason to ask "Leave site?".
  const keepsText = !!hold?.kept && !!holdKey && !readOnly
  const toKeep = useRef<ReturnType<typeof setTimeout>>(undefined)
  const keepSoon = useRef(() => {
    toKeep.current ??= setTimeout(() => {
      toKeep.current = undefined
      keepNow.current()
    }, KEEP_MS)
  })
  const keepNow = useRef(() => {
    // While blocks ask, what is kept is the text as you sent it, which asks again.
    if (typed.current && !askingNow.current && !latest.current.hold?.ended()) keep.current(typed.current)
  })
  useEffect(() => {
    if (!keepsText) return
    const leaving = () => void setTimeout(() => void latestSave.current(typed.current))
    const gone = () => keepNow.current()
    window.addEventListener('beforeunload', leaving)
    window.addEventListener('pagehide', gone)
    return () => {
      window.removeEventListener('beforeunload', leaving)
      window.removeEventListener('pagehide', gone)
      // Read-only from here, as when the page turns out archived: what was typed a moment ago is kept before the wait goes.
      if (toKeep.current !== undefined) keepNow.current()
      clearTimeout(toKeep.current)
      toKeep.current = undefined
    }
  }, [keepsText])
  // The text the editor was last set to, so a `base` it already shows is not set again under the caret.
  const shown = useRef(base)

  const openPicker = () => {
    picking.current = true
    const released = () => {
      picking.current = false
      window.removeEventListener('focus', released)
    }
    window.addEventListener('focus', released)
    picker.current?.click()
  }
  const pickFile = useRef(openPicker)
  pickFile.current = openPicker

  /* `/` File and a pasted picture: the upload first, then the block — its attributes are the upload's answer. */
  const attach = async (chosen: File[]) => {
    const uploadOne = latest.current.upload
    if (!uploadOne) return
    setUploadError(null)
    try {
      for (const file of chosen) {
        const attrs = await uploadOne(file)
        if (!editor || editor.isDestroyed) return
        editor.chain().focus().insertContent({ type: 'attachment', attrs }).run()
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : String(error))
    }
  }
  const attachTo = useRef(attach)
  attachTo.current = attach

  const editor = useEditor(
    {
      extensions: documentExtensions({
        latest,
        references,
        mentions,
        linkChips,
        table,
        upload: !!upload,
        readMarkdown: !!readMarkdown,
        comments: !!onCommentOnSelection,
        referenceView,
        attachmentView,
        pickFile,
        attach: attachTo,
        extensions,
      }),
      // Made once. A value coming back must not rebuild the editor under the caret; see the effect below.
      content: held ?? kept?.doc ?? codec.read(value, format),
      editable: !readOnly,
      editorProps: {
        // Focusable when read only too: the selection strip, and so Comment on its words, shows only in a focused view.
        attributes: {
          'aria-label': label,
          role: 'textbox',
          'aria-multiline': 'true',
          tabindex: '0',
          // A row or a card is its whole line (`LinkPlaces`), drawn on that line: a block inside it would push the
          // separator and trailing break ProseMirror puts beside it onto empty lines of their own (code review).
          class: richTextClassName('default', cn('outline-none [&_[data-link-place]]:inline-block [&_[data-link-place]]:w-full [&_[data-link-place]]:align-top', EDITOR_SELECTION_CLASSES)),
        },
        handleKeyDown: (view, event) => {
          if (event.key !== 'Escape') return false
          // An open list or chip menu closes first; the next Escape leaves.
          if (isSuggestionOpen() || isReferenceMenuOpen(view.state)) return false
          const { selection, tr } = view.state
          // Words selected: the first Escape lets go of them, which also closes the strip.
          if (!selection.empty) {
            view.dispatch(tr.setSelection(TextSelection.create(tr.doc, selection.to)))
            return true
          }
          view.dom.blur()
          return true
        },
      },
      onUpdate: ({ editor: e, transaction }) => {
        typed.current = e.getJSON()
        keepSoon.current()
        // A click on a box does not focus the field, so no blur will save it.
        if (isChecklistTick(transaction)) void latestSave.current(typed.current)
      },
      onFocus: () => setFocused(true),
      onBlur: () => {
        setFocused(false)
        // The file dialog took focus: the person has not left.
        if (picking.current) return
        // Yours, if you changed anything: it replaces what waited. If not, what waited is loaded as you leave (below).
        void latestSave.current(typed.current)
      },
    },
    [],
  )

  /*
    Someone else's save. Not in the editor: theirs is the text now. In it, or
    with your own text unsaved after a refusal or an ending: it waits, and the
    line below says so. Never over a save that is still out.
  */
  const arrived = value !== base && value !== superseded && !own.current.has(value)
  // Read only, there is nothing of yours to keep: theirs loads even while you select words to comment on.
  if (arrived && (readOnly || (!focused && !saving && !failed && !restored && !asking))) {
    own.current.clear()
    setBase(value)
  }
  const waiting = arrived && !readOnly && (focused || failed || restored || !!asking)

  // The text the editor should hold, set into it when it changes — never under your own typing, which `shown` already holds.
  useEffect(() => {
    saved.current = base
    if (!editor || editor.isDestroyed || base === shown.current) return
    editor.commands.setContent(latest.current.codec.read(base, latest.current.format), { emitUpdate: false })
    shown.current = base
    typed.current = null
  }, [editor, base])

  // Made read only or editable while open: the editor follows, without being made again.
  useEffect(() => {
    if (editor && !editor.isDestroyed && editor.isEditable === readOnly) editor.setEditable(!readOnly, false)
  }, [editor, readOnly])

  const empty = useEditorState({ editor, selector: ({ editor: ed }) => !ed || (ed.isEmpty && onlyPlainLines(ed)) })

  // "Load it": theirs replaces what you have not saved.
  const load = () => {
    letGo.current()
    setBase(latest.current.value)
    setFailed(null)
    setRestored(false)
    // Theirs replaces yours whole, so nothing is left to choose.
    ask(null)
    slots.current.clear()
  }

  // Closing saves on the way out. Not when the sign-in ended: the save would be refused and reported as lost over
  // the passkey screen, and the text is held on the device instead. Not while blocks ask: nothing is saved until chosen.
  useEffect(
    () => () => {
      left.current = true
      if (ended()) return
      const draft = asked()
      if (draft) latest.current.onLeftUnsaved?.(latest.current.codec.write(draft).value)
      else void latestSave.current(typed.current)
    },
    [],
  )

  useEffect(() => {
    current.current = editor
    onEditor?.(editor)
    return () => onEditor?.(null)
  }, [editor, onEditor])

  // The blocks that ask, drawn in the text; none once every one is chosen.
  const askedIds = asking?.blocks
  useEffect(() => {
    if (editor && !editor.isDestroyed) setAskedBlocks(editor, askedIds ?? [], slotOf)
  }, [editor, askedIds, slotOf])

  /*
    One block chosen: yours or theirs in its place, or the block gone when the
    one chosen deleted it. The last choice saves, after their text.
  */
  const choose = (id: string, side: Side) => {
    const now = askingNow.current
    if (!editor || editor.isDestroyed || !now) return
    const chosen = blockOf(side === 'mine' ? now.mine : now.theirs, id)
    const at = blockAt(editor.state.doc, id)
    if (at) {
      const end = at.pos + at.node.nodeSize
      const tr = chosen ? editor.state.tr.replaceWith(at.pos, end, editor.schema.nodeFromJSON(chosen)) : editor.state.tr.delete(at.pos, end)
      editor.view.dispatch(tr)
    }
    typed.current = editor.getJSON()
    const rest = now.blocks.filter((block) => block !== id)
    if (rest.length > 0) {
      ask({ ...now, blocks: rest })
      return
    }
    ask(null)
    slots.current.clear()
    void latestSave.current(typed.current)
  }

  const who = changedBy?.name ?? 'Someone'
  const drawn = (
    <div className="flex flex-col gap-1">
      {asking?.sinceOpened && <FieldLine tone="helper">This page changed since you opened it.</FieldLine>}
      <EditorBlockHandle editor={editor} actions={blockRows}>
        {/* A table's handles and ➕ bars while you point at it; the block handle stays the table's. */}
        <EditorTableControls editor={editor}>
          <EditorContent editor={editor} className="-mx-2 cursor-text px-2 py-1" data-document-editor="" />
        </EditorTableControls>
        {empty && !readOnly && placeholder && (
          <span aria-hidden className="pointer-events-none absolute left-0 top-1 text-body-2 text-text-muted">
            {placeholder}
          </span>
        )}
      </EditorBlockHandle>
      {/* Read only with comments off, the strip would have nothing in it: no strip. */}
      {(!readOnly || onCommentOnSelection || !!selectionActions?.length) && <SelectionToolbar
        editor={editor}
        marks={readOnly ? [] : ['bold', 'italic', 'underline', 'code']}
        link={!readOnly}
        actions={[
          ...(onCommentOnSelection
            ? [
                {
                  label: 'Comment',
                  icon: <IconMessagePlus size={16} stroke={1.5} />,
                  run: (ed: Parameters<NonNullable<SelectionAction['run']>>[0]) => {
                    const anchor = anchorOfSelection(ed)
                    if (!anchor) return
                    // The draft's highlight keeps what is selected marked; the selection itself can go.
                    ed.commands.setTextSelection(ed.state.selection.to)
                    onCommentOnSelection(anchor)
                  },
                },
              ]
            : []),
          ...(selectionActions ?? []),
        ]}
      />}
      <ReferenceMenuView editor={editor} />
      {/* Always there, so `/` → File, made as the editor opened, has a dialog to open even if `upload` came and went. */}
      <FilePicker ref={picker} multiple onPick={(files) => void attach(files)} />
      {asking?.blocks.flatMap((id) => {
        const mine = blockOf(asking.mine, id)
        const card = <YourVersion words={mine ? wordsOf(mine) : 'You deleted this block.'} onUseMine={() => choose(id, 'mine')} onDismiss={() => choose(id, 'theirs')} />
        // Beside the words, and under the block at phone width: one is shown at a time (`ASKED_BLOCK_CLASSES`).
        // @estiva-escape(estiva/no-hand-rolled-behaviour): into the block's slot in the text (AskedBlocks), not a floating panel.
        return (['beside', 'under'] as const).map((where) => createPortal(card, slotOf(id, where), `${id} ${where}`))
      })}
      {waiting && !merges && (
        <FieldLine tone="helper">
          {`${who} saved a newer version.`}{' '}
          {/* Pressing it must not take focus from the editor: that blur would save yours over theirs first. */}
          <Button variant="muted" size="small" onMouseDown={(event) => event.preventDefault()} onClick={load}>
            Load it
          </Button>{' '}
          {/* What Load it costs, said where it is pressed (Miky, WBD-3's /land, 20 October). */}
          (replaces your changes)
        </FieldLine>
      )}
      {uploadError && <FieldLine tone="error">{uploadError}</FieldLine>}
      {failed && <FieldLine tone="error">{failed}</FieldLine>}
    </div>
  )
  return <>{wrap ? wrap(drawn, editor) : drawn}</>
}

/** What a document's editor is built from: the app's parts, and its latest handlers, read through `latest` (the editor is made once). */
export interface DocumentGrammar {
  latest: {
    current: {
      references?: DocumentReferences
      mentions?: DocumentMentions
      upload?: unknown
      readMarkdown?: (text: string) => JSONContent | undefined
    }
  }
  references?: DocumentReferences
  mentions?: DocumentMentions
  linkChips?: LinkChipsOptions
  /** `/` → Table. */
  table: boolean
  /** `/` → Upload, and a pasted picture placed. */
  upload: boolean
  /** Markdown pasted as plain text lands as blocks. */
  readMarkdown: boolean
  /** The comment highlights. */
  comments: boolean
  referenceView?: ComponentType<ReferenceViewProps>
  attachmentView?: ComponentType<AttachmentViewProps>
  /** Opens the file dialog, for `/` → Upload. */
  pickFile: { current: () => void }
  /** Uploads and places pasted pictures. */
  attach: { current: (files: File[]) => Promise<void> }
  extensions: readonly AnyExtension[]
}

/**
 * A document's grammar, one list for every editor of a document (`DocumentEditor`, `DocumentField`): the blocks, the
 * marks, links where they sit, `/`, and `[` and `@` when the app gives them.
 */
export function documentExtensions({ latest, references, mentions, linkChips, table, upload, readMarkdown, comments, referenceView, attachmentView, pickFile, attach, extensions }: DocumentGrammar): AnyExtension[] {
  return [
    DocumentKit.configure({
      strike: false,
      heading: { levels: [1, 2, 3] },
      dropcursor: blockDropCursor,
      codeBlock: false,
      // A link on words is made by pasting a URL over them or by the strip's Link, and opens on a click, as a bare
      // address does — through `BareLinks`, which opens only a followable address and never hands the tab this window;
      // Tiptap's own click opens without that. A bare address stays text: a link made on it by typing would change what is saved.
      link: { openOnClick: false, shouldAutoLink: () => false, HTMLAttributes: LINK_MARK_ATTRIBUTES },
    }),
    PasteOverWords,
    KeptSelection,
    BareLinks,
    CodeBlockColours,
    TableKit.configure({ table: { resizable: false } }),
    BlockId,
    // A block a refused save asks about, drawn so a save never carries it.
    AskedBlocks,
    Checklist,
    Callout,
    // A link is being edited only while the caret is on its line: anywhere else on the page it previews on hover.
    ReferenceNode.configure({ view: referenceView ?? null, editingLine: true }),
    // A link's chip in a sentence, its row alone on its line, its card in the row's place (SPEC §13.3).
    LinkPlaces,
    // A click on a link offers Open, and alone on its line Show as Row or Card.
    ReferenceMenu,
    UnknownBlock,
    AttachmentNode.configure({ view: attachmentView ?? null }),
    SlashCommands.configure({ sections: slashSections({ table, upload, pickFile }) }),
    ...(references
      ? [
          ReferenceTrigger.configure({
            items: () => [],
            sections: (query) => latest.current.references?.sections(query) ?? [],
            subscribe: (listener) => latest.current.references?.subscribe?.(listener) ?? (() => {}),
            nodeName: 'reference',
            ariaLabel: references.ariaLabel,
            sectionLabel: references.sectionLabel,
            icon: references.icon ?? null,
          }),
        ]
      : []),
    ...(mentions
      ? [PersonReference.configure({ people: () => latest.current.mentions?.people() ?? [], uriOf: (person) => latest.current.mentions?.uriOf(person) ?? null })]
      : []),
    ...(linkChips ? [LinkChips.configure(linkChips)] : []),
    ...(upload
      ? [
          // A pasted picture is placed as `/` File places one; text on the clipboard stays text.
          PastedImages.configure({
            onImages: (pasted) => {
              if (!latest.current.upload) return false
              void attach.current(pasted)
              return true
            },
          }),
        ]
      : []),
    // Markdown pasted as plain text lands as the blocks it spells, tables included.
    ...(readMarkdown ? [PastedMarkdown.configure({ read: (text) => latest.current.readMarkdown?.(text) })] : []),
    // Where each comment is, drawn as a decoration, so a save never carries it.
    ...(comments ? [CommentHighlights] : []),
    // What was marked on the page, drawn whether or not it takes comments.
    PassageMarks,
    ...extensions,
  ]
}

/**
 * `/`: the shared Format section with a document's checklist and callouts,
 * then Insert with what this editor can do. File and Mention type `[` and `@`,
 * so their lists open; Upload picks a file from the computer (Miky, 15 October
 * QA and 20 October at the Storybook: "File" for `[`, a Mention row, "Upload").
 */
function slashSections({ table, upload, pickFile }: { table: boolean; upload: boolean; pickFile: { current: () => void } }): SlashSection[] {
  const insert: SlashCommand[] = [
    // Three by three with a header row, as every app's Insert → Table makes it.
    ...(table ? [{ key: 'insert-table', row: { label: 'Table' }, run: (editor: Editor) => void editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() }] : []),
    // Offered only where the editor has the list the row opens.
    { key: 'insert-link', row: { label: 'File', shortcut: '[' }, keywords: ['[', 'link', 'reference'], needs: ['referenceTrigger'], run: typeTrigger('[') },
    ...(upload ? [{ key: 'insert-upload', row: { label: 'Upload' }, keywords: ['attach', 'file', 'picture'], run: () => pickFile.current() }] : []),
    { key: 'insert-mention', row: { label: 'Mention', shortcut: '@' }, keywords: ['@', 'person', 'people'], needs: ['personReference'], run: typeTrigger('@') },
  ]
  return [formatSection('block'), ...(insert.length > 0 ? [{ label: 'Insert', commands: insert }] : [])]
}
