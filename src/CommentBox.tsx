import { Fragment, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type DragEvent, type ReactNode } from 'react'
import { Extension, nodePasteRule, type AnyExtension, type EditorOptions } from '@tiptap/core'
import { Plugin, PluginKey, Selection } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { Editor, type JSONContent } from '@tiptap/react'
import { REFUSAL_REASONS, refusalCause, refusalReason, tooLarge, uploadRefusal } from '@estiva-app/conversation'
import { IconLock, IconPaperclip, IconSquareRounded, IconX } from '@tabler/icons-react'
import { AttachedCard } from './AttachedCard'
import { AttachmentCard } from './AttachmentCard'
import { ReferenceNode, type ReferenceViewProps } from './BlockNodes'
import { Button } from './Button'
import { Card } from './Card'
import { cn } from './cn'
import { BoxFrame, ComposeKeys, COMPOSE_EDITOR_CLASSES, isEmptyDoc as isEmpty, SendBox } from './commentBoxFrame'
import {
  CaptionedReference,
  PersonMention,
  ReferenceTrigger,
  SlashCommands,
  UrgentPersonMention,
  formatSection,
  typeTrigger,
  type CodeFormat,
  type MentionPerson,
  type ReferenceSection,
  type SlashCommand,
  type SlashSection,
} from './ComposerTriggers'
import { FieldLine } from './Field'
import { FilePicker } from './FilePicker'
import { IconButton } from './IconButton'
import { inTheBox } from './linked'
import { LinkedIcon } from './LinkParts'
import { linkedKindOfReference } from './LinkPlaces'
import { BoxKit, boxContent, LINK_MARK_ATTRIBUTES, PasteOverWords } from './links'
import { PastedImages } from './PastedImages'
import { KeptSelection } from './SelectionToolbar'
import { isSuggestionOpen } from './suggestionPopup'
import { ToolbarButton } from './Toolbar'
import { caretOnOpen } from './threadCard'
import { sendsInLayout } from './conversationScroll'
import { holdSend, readHeldSends, releaseSend, takeHeldSends } from './heldSend'

/**
 * The words a document says, and where a person or a link stands in them, without marks or attributes: a draft read
 * back from its stored text gives a chip other attributes than the document it was kept from, and must still match.
 */
function wordsOf(doc: JSONContent): string {
  if (typeof doc.text === 'string') return doc.text
  const own = doc.content || doc.type === 'paragraph' || doc.type === 'hardBreak' ? '' : `[${doc.type ?? ''}]`
  return `${own}${(doc.content ?? []).map(wordsOf).join(doc.type === 'doc' ? '\n' : '')}`.trim()
}
const sameWords = (a: JSONContent, b: JSONContent) => wordsOf(a).replace(/\s+/g, ' ') === wordsOf(b).replace(/\s+/g, ' ')

/**
 * The one box every app writes a comment, a reply and a chat line in, from the
 * approved prototype (`concept/comments-everywhere`, Miky 17 October): the
 * box's one frame (`commentBoxFrame`) with everything each app built around it — `@`,
 * `!@`, `[` and `/`, the keys, drafts, files, the edit mode, sending and a
 * refused send. An app hands over only its people, its `[` sections, its `/`
 * Insert rows and a send that says whether the relay accepted it.
 *
 * It speaks the editor's document. What that document writes as a message,
 * and the document an edit or a draft opens with, are `@estiva-app/conversation`'s
 * (`composerText`, `composerDocument`, `composerDraft`).
 *
 * why: https://github.com/estiva-app/estiva-docs/blob/main/decisions/every-app-writes-and-reacts-with-one-shared-box.md
 */

/**
 * What the relay said about a send, an edit or a reaction. `reason` is the refusal as it came (the relay's words, an
 * `Error`, an HTTP body, or `{ cause }` for an app's own): the box says it in `@estiva-app/conversation`'s plain words
 * (`refusalReason`), the same in every app, never the relay's.
 */
export type SendAnswer = { accepted: true } | { accepted: false; reason: unknown }

/** What an upload answered: the app's own record of the file, or why not, as it came; the card says `uploadRefusal`'s line. */
export type UploadAnswer = { accepted: true; value: unknown } | { accepted: false; reason: unknown }

/** Where a file in the box is: Send waits for one uploading. */
export type BoxFileState = 'uploading' | 'ready' | 'failed'

/** A file in the box. */
export interface BoxFile {
  id: string
  name: string
  size?: number
  contentType?: string
  state: BoxFileState
  /** Why it failed, under its name. */
  note?: string
  /** What `upload` answered for it: the app's own record (an `imeta`, a URL). */
  value?: unknown
}

/**
 * Why a send was refused. "This message was deleted" is an edit's, a reaction's (Decided, ONE-4) and a reply's, whose
 * message may have gone while it was written (Decided, ONE-10, 9 November); a new top-level message refused the same
 * way is one you can no longer write here.
 */
function sendRefusal(reason: unknown, reply: boolean): string {
  const cause = refusalCause(reason)
  return REFUSAL_REASONS[cause === 'gone' && !reply ? 'no-access' : cause]
}

/** A draft, in the box's terms — `@estiva-app/conversation`'s `composerDraft` is one. */
export interface CommentBoxDraft {
  read(): JSONContent | undefined
  write(body: JSONContent): void
  clear(): void
}

/** Editing something already sent: the same box, with Cancel and Save. */
export interface CommentBoxEdit {
  /** What it says now, as `composerDocument` opens it. */
  body: JSONContent
  /** Its files, which can be taken off; with `upload` and `writesFiles`, more can be added by `/` → Upload, a paste or a drop. A box reopened after a refusal is given the files that save carried. */
  files?: BoxFile[]
  /**
   * The app's `onSave` writes the files it is handed, so a file can be added while editing (with `upload`).
   * Opt-in, so an app whose save drops them never offers it: a file added and silently lost.
   */
  writesFiles?: boolean
  /** Why the relay refused this edit, as it came, when the app reopens a box it closed at once: said under it as it opens. Read as the box opens, so a reopen is a new box (a new `key`). */
  refused?: unknown
  onCancel: () => void
  /** Save; the box holds the words until the answer, and a refusal is said under it. */
  onSave: (body: JSONContent, files: BoxFile[], under: BoxSentUnder) => Promise<SendAnswer>
}

/**
 * What a draft shows under the box, as the app reads it from the box's
 * document — `@estiva-app/conversation`'s `boxReadOf`, which reads it as the
 * message will be sent (why:
 * https://github.com/estiva-app/estiva-docs/blob/main/decisions/a-link-on-words-counts-toward-the-card.md).
 */
export interface BoxUnderRead {
  /** The one card, before any ✕: what it names, and the app's own view of it, drawn as it draws a sent one. */
  card?: { value: string; view: ReactNode }
  /** The live parts, drawn as the app draws them under a sent message. An edit carries none, so the edit box shows none. */
  parts?: readonly { key: string; view: ReactNode }[]
  /** Everything the draft names. A ✕ is forgotten once what it took off is no longer named, so a link put back gets its card again. */
  names: readonly string[]
}

/** What the box shows under itself while something is written. */
export interface BoxUnder {
  /** Read on every change, and once more as it is sent. */
  read: (body: JSONContent) => BoxUnderRead
  /** Called with a listener; call it when `read` would answer differently (what a link names came back). */
  changed?: (listener: () => void) => () => void
}

/** What was under the box as it was sent or saved. */
export interface BoxSentUnder {
  /** The card still shown, by what it names: absent when there was none, or ✕ took it off. */
  card?: string
}

/** What a new comment will be on, above the box (Leaf's "On “words”", Ship's block: each hand-made until 3 November). */
export interface BoxAbout {
  /** The line: what the posted card's `about` will show. */
  view: ReactNode
  /** ✕ beside it, in the app's words: "Comment on the whole document instead", "Remove". Absent, no ✕. */
  remove?: { label: string; onRemove: () => void }
}

/**
 * A box whose first line is a title and the rest its text: the first line is drawn in the weight a title is read in,
 * each of the first two lines says what it is for while it is empty, and the second is always there, so a click lands
 * on it.
 */
export interface BoxTitled {
  /** Said on the first line while it is empty: "Title". */
  title: string
  /** Said on the second line while it is empty: "Add details (optional)". */
  text: string
}

export interface CommentBoxProps {
  /** Who `@` and `!@` offer. */
  people: readonly MentionPerson[]
  /** What `[` lists for what was typed, already in the app's order. Absent, `[` opens nothing. */
  references?: (query: string) => readonly ReferenceSection[]
  /** Called with a listener while `[` is open; call it when `references` would answer differently (a search landed). */
  referencesChanged?: (listener: () => void) => () => void
  /**
   * A `[` row's and chip's 16px icon from what it points at. Absent, the kit's icon for the kind its address names
   * (`LinkedIcon`), and a neutral square for an address that names none.
   */
  referenceIcon?: (uri: string | null) => ReactNode | undefined
  /** The app's own `/` Insert rows, after the shared Format section: {@link commentBoxRows} and its own. */
  insert?: readonly SlashCommand[]
  /** `/` → Code: a mark inside the line, or a block. */
  code?: CodeFormat
  /** Send what is written, with the files that are ready and the card still shown; resolves with the relay's answer. */
  send: (body: JSONContent, files: BoxFile[], under: BoxSentUnder) => Promise<SendAnswer>
  /** The card and parts in the box while something is written, with the files, ✕ on the card. Absent, there are none. */
  under?: BoxUnder
  /**
   * What the new comment will be on, in a strip above the box on the inset fill: the `about` the posted card will carry
   * (a `QuotedLine`, the app's words for a block), with ✕ in it, in the app's words, to drop it. Not drawn on an edit or
   * a closed box.
   */
  about?: BoxAbout
  /**
   * The app shows a send before the relay answers: the box empties at once,
   * and a refusal puts the words back. Otherwise the box holds the words, shut,
   * until the answer.
   */
  showsAtOnce?: boolean
  /**
   * The box answers a message, which can be deleted while you write: a send refused because it went says "this message
   * was deleted, or you can no longer write here". A box that starts something new says "you can no longer write here".
   */
  reply?: boolean
  /** The editor's accessible name: what the box is for. */
  label: string
  /** Said in the empty box. */
  placeholder: ReactNode
  /** Keeps what is written when the box goes away. Give the box a React `key` per destination. */
  draft?: CommentBoxDraft
  /**
   * Where this box's unanswered sends are kept for its tab: the draft's key with the signed-in person's key, so nobody
   * else signing in on the tab sends them. Given, a send cut short when the app took the tab to sign in
   * ({@link leavingToSignIn}) goes out once, by itself, when the box is back in that tab. The app calls
   * {@link forgetHeldSends} at sign-out.
   */
  sendKey?: string
  /** Editing something already sent. */
  edit?: CommentBoxEdit
  /** Offers the paperclip, `/` → File, a pasted picture and a dropped file: uploads one, and answers. */
  upload?: (file: File) => Promise<UploadAnswer>
  /** The file picker's `accept`. */
  accept?: string
  /** The box cannot write here (an archived file, signed out): a line saying why takes its place. Closed from the start, it builds no editor. */
  closed?: { reason: ReactNode }
  /**
   * How a link the box holds is drawn — a pasted one, a pasted `nostr:` address, and a `[` pick alike: the app's view
   * of the kit's `LinkChip`, told it is being edited (no preview; a click stays in the draft). Absent, a `nostr:`
   * reference reads as its URI and a `[` pick as its caption.
   */
  referenceView?: ComponentType<ReferenceViewProps>
  /** The app's own extra editor extensions: link chips, highlights. */
  extensions?: readonly AnyExtension[]
  autoFocus?: boolean
  /** Called with what was sent once it went out: at once when `showsAtOnce`, else on the answer. */
  onSent?: (body: JSONContent, files: BoxFile[], under: BoxSentUnder) => void
  /** Called when a send shown at once was refused, so the app takes it back. */
  onRefused?: () => void
  /** The bar down the text's left edge shows while this holds, besides while an urgent mention is in the box: the app's own marks (a highlight). */
  marked?: (editor: Editor) => boolean
  /** Called with the box's editor once it is drawn, and with `null` as it goes: an app's launcher inserts into the box last used. */
  onEditor?: (editor: Editor | null) => void
  /** A row inside the box, 12px over the words: small `Tabs` choosing what is written. Not on an edit. */
  top?: ReactNode
  /**
   * Only these people read what is written here, `name` saying who they are ("Group one"): a mention of anyone else
   * draws a line in the box, "Person two isn't in Group one and won't see this.", in a send and in an edit. Nothing is
   * refused: it still sends. Unknown `members` (still being read, or a read that failed) warn of nobody.
   */
  readers?: { name: string; members?: ReadonlySet<string> }
  /** Send in words ("Post") in place of the arrow, for a box whose words land under it, not up in a thread above it. */
  sendLabel?: string
  /** The first line is a title, the rest its text (`BoxTitled`): `placeholder` is then not drawn. Not on an edit. */
  titled?: BoxTitled
  className?: string
}

const ATTACH_EVENT = 'commentbox:attach'

/** Asks the box around the editor for a file, as the paperclip does. */
const askForFile = (editor: Editor) => editor.view.dom.dispatchEvent(new CustomEvent(ATTACH_EVENT, { bubbles: true }))

/**
 * The `/` Insert rows the kit offers. Pass the ones an app can perform, in
 * its order, with its own after them; an edit drops Upload and Urgent itself.
 * `file` is the Upload row, named as in a document's `/`.
 */
export const commentBoxRows: Readonly<Record<'file' | 'mention' | 'urgent' | 'reference', SlashCommand>> = {
  file: { key: 'insert-file', row: { label: 'Upload' }, keywords: ['attach', 'file', 'picture'], run: askForFile },
  mention: { key: 'insert-mention', row: { label: 'Mention', shortcut: '@' }, keywords: ['@', 'Mention a person'], run: typeTrigger('@') },
  urgent: { key: 'insert-urgent', row: { label: 'Urgent', shortcut: '!@' }, keywords: ['!@', 'Urgent mention'], run: typeTrigger('!@') },
  reference: { key: 'insert-reference', row: { label: 'Reference', shortcut: '[' }, keywords: ['[', 'Reference'], run: typeTrigger('[') },
}

/** Ctrl/Cmd+Enter sends as Enter does; Escape cancels an edit (an open list, or the selection strip, takes Escape first). */
const BoxKeys = Extension.create<{ onEscape: (editor: Editor) => boolean }>({
  name: 'commentBoxKeys',
  addOptions() {
    return { onEscape: () => false }
  },
  addKeyboardShortcuts() {
    return {
      'Mod-Enter': ({ editor }) => (editor.storage as unknown as { composeKeys?: { send: (() => boolean) | null } }).composeKeys?.send?.() ?? false,
      // Open now, with no grace: the first Escape closes a list, the next is a deliberate cancel (suggestionPopup).
      Escape: ({ editor }) => (isSuggestionOpen() ? false : this.options.onEscape(editor as unknown as Editor)),
    }
  },
})

/** What `removed` still holds of what the draft names; the same set when nothing was forgotten. */
const stillNamed = (removed: ReadonlySet<string>, names: readonly string[]): ReadonlySet<string> =>
  [...removed].every((value) => names.includes(value)) ? removed : new Set([...removed].filter((value) => names.includes(value)))

const SQUARE = <IconSquareRounded size={16} stroke={1.5} className="text-text-secondary" />
const SMALL_SQUARE = <IconSquareRounded size={14} stroke={1.5} />

/** The kit's icon for the kind a `nostr:` address names, at a row's or a chip's size; nothing for one that names none. */
function kindIconOf(uri: string | null, size: 14 | 16): ReactNode | undefined {
  const kind = uri ? linkedKindOfReference(uri) : undefined
  return kind ? <LinkedIcon kind={kind} size={size} /> : undefined
}

/**
 * A `nostr:` address pasted into the box becomes its link at once, as a pasted app URL does (Katerina, 30 Oct): a file
 * (`naddr`) or a message (`nevent`, `note`), drawn by the app's `referenceView`. A person's (`npub`) stays the text
 * it is; `@` names a person.
 */
const PastedAddresses = Extension.create({
  name: 'pastedAddresses',
  addPasteRules() {
    const type = this.editor.schema.nodes.reference
    if (!type) return []
    return [
      nodePasteRule({
        find: /nostr:(?:naddr1|nevent1|note1)[023456789acdefghjklmnpqrstuvwxyz]+/g,
        type,
        getAttributes: (match) => ({ uri: match[0] }),
      }),
    ]
  },
})

/**
 * The first line in the weight a title is read in, and an empty line's words drawn before it as the box's own
 * placeholder is: muted, taking no room, never in the way of a click.
 */
const TITLED_LINE_CLASSES = {
  title: 'font-medium text-text-primary',
  empty: 'before:pointer-events-none before:float-left before:h-0 before:text-text-muted before:content-[attr(data-placeholder)]',
}

/**
 * The caret after the last word, as a box opens. Under a closing list, heading or code block (any block but a paragraph) the editor
 * keeps an empty line to write below it, and `focus('end')` would land there once any change has made it: an edit
 * would then open under the list, and what is typed would be saved as a paragraph of its own.
 */
function focusAfterLastWord(editor: Editor, options?: { scrollIntoView?: boolean }) {
  const { doc } = editor.state
  const last = doc.lastChild
  const before = doc.childCount > 1 ? doc.child(doc.childCount - 2) : null
  if (last && before && last.type.name === 'paragraph' && last.content.size === 0 && before.type.name !== 'paragraph') {
    const end = Selection.near(doc.resolve(doc.content.size - last.nodeSize), -1)
    editor.commands.focus(end.from, options)
    return
  }
  editor.commands.focus('end', options)
}

const titledKey = new PluginKey('titledLines')

/**
 * The box's lines while it is `titled`: the second line is put back whenever it goes (an empty box, a send), and each
 * of the first two says what it is for while it is empty. Reads the box's latest `titled` on every change.
 */
const TitledLines = Extension.create<{ titled: () => BoxTitled | undefined }>({
  name: 'titledLines',
  addOptions() {
    return { titled: () => undefined }
  },
  addProseMirrorPlugins() {
    const read = this.options.titled
    return [
      new Plugin({
        key: titledKey,
        appendTransaction: (_transactions, _before, state) => {
          if (!read() || state.doc.childCount >= 2) return null
          return state.tr.insert(state.doc.content.size, state.schema.nodes.paragraph.create()).setMeta('addToHistory', false)
        },
        props: {
          decorations: (state) => {
            const titled = read()
            if (!titled) return null
            const lines: Decoration[] = []
            state.doc.forEach((node, offset, index) => {
              if (index > 1) return
              const empty = node.content.size === 0
              const className = cn(index === 0 && TITLED_LINE_CLASSES.title, empty && TITLED_LINE_CLASSES.empty)
              if (!className) return
              lines.push(Decoration.node(offset, offset + node.nodeSize, { class: className, ...(empty ? { 'data-placeholder': index === 0 ? titled.title : titled.text } : {}) }))
            })
            return DecorationSet.create(state.doc, lines)
          },
        },
      }),
    ]
  },
})

/** What the box's editor reads as it runs: the box holding it now, swapped in when a box takes a spare. */
interface BoxLive {
  edit?: CommentBoxEdit
  /** The box's first line is a title: each empty line's words. */
  titled?: BoxTitled
  people: readonly MentionPerson[]
  references?: CommentBoxProps['references']
  referencesChanged?: CommentBoxProps['referencesChanged']
  referenceIcon?: CommentBoxProps['referenceIcon']
  /** Takes pasted pictures; false when the box takes no files. */
  attach: (files: File[]) => boolean
}

/** One editor's link to the box holding it: the live props, and the `/` sections the box refills every render. */
interface BoxHold {
  current: BoxLive
  sections: SlashSection[]
}

/** What an app adds to every box's editor: a spare is built only for these. */
interface BoxApp {
  extensions: readonly AnyExtension[]
  referenceView: ComponentType<ReferenceViewProps> | null
}

const NO_EXTENSIONS: readonly AnyExtension[] = []
const sameApp = (a: BoxApp, b: BoxApp) =>
  a.referenceView === b.referenceView && a.extensions.length === b.extensions.length && a.extensions.every((one, i) => one === b.extensions[i])

function boxExtensions(hold: BoxHold, app: BoxApp): AnyExtension[] {
  // The app's icons when it gives them; the kit's for the kind each address names otherwise (Katerina, 30 Oct).
  const own = (uri: string | null, size: 14 | 16) => (hold.current.referenceIcon ? hold.current.referenceIcon(uri) : kindIconOf(uri, size))
  const iconFor = (uri: string | null) => own(uri, 16)
  return [
    // A link drawn as one, as in a document: it read as plain words in the box before (Katerina, 29 Oct).
    BoxKit.configure({ link: { openOnClick: false, HTMLAttributes: LINK_MARK_ATTRIBUTES } }),
    PasteOverWords,
    KeptSelection,
    ComposeKeys,
    BoxKeys.configure({
      onEscape: (ed) => {
        const editing = hold.current.edit
        if (!editing) return false
        // Words selected: the strip is over them, and the first Escape closes it, leaving the caret at their end.
        // The next is the deliberate cancel, as with an open list (Katerina, 21 Oct: the edit box gets the strip).
        const { selection } = ed.state
        if (!selection.empty) {
          ed.commands.setTextSelection(selection.to)
          return true
        }
        editing.onCancel()
        return true
      },
    }),
    PersonMention.configure({ people: () => hold.current.people }),
    // An edit makes nobody urgent (CON-24): `!@` opens no list there, as `/` offers no Urgent.
    UrgentPersonMention.extend({
      addOptions() {
        const parent = this.parent!()
        return { ...parent, suggestion: { ...parent.suggestion, allow: () => !hold.current.edit } }
      },
    }).configure({ people: () => hold.current.people }),
    // A `[` pick draws as the app draws every other link in the box (Katerina, 30 Oct: one chip look in every box).
    CaptionedReference.configure({ icon: SMALL_SQUARE, iconFor: (uri) => own(uri, 14), view: app.referenceView }),
    ReferenceTrigger.configure({
      items: () => [],
      sections: (query) => hold.current.references?.(query) ?? [],
      subscribe: (listener) => hold.current.referencesChanged?.(listener) ?? (() => {}),
      ariaLabel: 'References',
      sectionLabel: 'References',
      icon: SQUARE,
      iconFor,
    }),
    SlashCommands.configure({ sections: hold.sections }),
    ReferenceNode.configure({ view: app.referenceView }),
    ...(app.referenceView ? [PastedAddresses] : []),
    PastedImages.configure({ onImages: (files: File[]) => hold.current.attach(files) }),
    TitledLines.configure({ titled: () => (hold.current.edit ? undefined : hold.current.titled) }),
    ...app.extensions,
  ]
}

interface Held {
  editor: Editor
  hold: BoxHold
  destroyAt?: ReturnType<typeof setTimeout>
}

function buildBox(app: BoxApp, options: Partial<EditorOptions>): Held {
  const hold: BoxHold = { current: { people: [], attach: () => false }, sections: [] }
  return { editor: new Editor({ ...options, content: boxContent(options.content as JSONContent | undefined), extensions: boxExtensions(hold, app) }), hold }
}

/*
  A box's editor, built ahead, as Peek's composer has been since 4ef41d41:
  building one (schema, commands, view) is the longest single step in drawing
  a box. One is built while the page is idle for the app `keepCommentBoxWarm`
  names, and the next empty box with those extensions takes it and builds the
  next; any other box builds its own on the spot.
*/
let warmApp: BoxApp | null = null
let spare: Held | null = null
let sparing = false

function scheduleSpare() {
  if (!warmApp || spare || sparing || typeof window === 'undefined' || !window.requestIdleCallback) return
  sparing = true
  window.requestIdleCallback(() => {
    sparing = false
    // No autofocus: it would fire on the detached spare. The box that takes it focuses it.
    if (warmApp && !spare) spare = buildBox(warmApp, { autofocus: false })
  })
}

/** Keeps an editor built ahead for the next empty box given these `extensions` and `referenceView`, so it opens at once. */
export function keepCommentBoxWarm(app: { extensions?: readonly AnyExtension[]; referenceView?: ComponentType<ReferenceViewProps> } = {}): void {
  const next = { extensions: app.extensions ?? NO_EXTENSIONS, referenceView: app.referenceView ?? null }
  if (warmApp && sameApp(warmApp, next)) return
  warmApp = next
  spare?.editor.destroy()
  spare = null
  scheduleSpare()
}

/** `useEditor` with no deps, taking a spare when one fits: built once, given the latest `editorProps`, destroyed when the box goes. */
function useBoxEditor(app: BoxApp, content: JSONContent | undefined, options: Pick<EditorOptions, 'editable' | 'editorProps'>): Held {
  const args = useRef({ app, content, options })
  args.current = { app, content, options }
  const [held, setHeld] = useState(() => {
    const fits = !content && spare && !spare.editor.isDestroyed && warmApp && sameApp(warmApp, app)
    const taken = fits ? spare : null
    if (taken) {
      spare = null
      taken.editor.setOptions(options)
    }
    const one = taken ?? buildBox(app, { ...options, content })
    // A render thrown away never mounts: what it built goes with it. Later than React lets a transition run (5 s).
    one.destroyAt = setTimeout(() => one.editor.destroy(), 10_000)
    scheduleSpare()
    return one
  })
  // Mounted, it is this box's until it unmounts — and not remounted at once, as in StrictMode.
  useLayoutEffect(() => {
    clearTimeout(held.destroyAt)
    /*
      Shown again after React kept its state but ran this cleanup (a Suspense boundary
      that suspended again, an <Activity> that hid it): the editor went, so build one
      from what the box would open with now — its draft holds what was typed.
    */
    if (held.editor.isDestroyed) {
      const { app: now, content: opening, options: current } = args.current
      setHeld(buildBox(now, { ...current, content: opening }))
      return
    }
    return () => {
      held.destroyAt = setTimeout(() => held.editor.destroy(), 1)
    }
  }, [held])
  // The attributes are what changes after it is built: the label.
  const props = useRef(options.editorProps)
  props.current = options.editorProps
  const attributes = JSON.stringify(options.editorProps.attributes ?? {})
  useEffect(() => {
    if (!held.editor.isDestroyed) held.editor.setOptions({ editorProps: props.current })
  }, [held, attributes])
  return held
}

/** Whether the document holds an urgent mention: the box draws its bar while one is in it. */
const holdsUrgent = (editor: Editor): boolean => {
  let found = false
  editor.state.doc.descendants((node) => {
    if (node.type.name === 'urgentMention') found = true
    return !found
  })
  return found
}

const NOBODY: readonly string[] = []

/**
 * The names of the people mentioned in the box who are not among `members`, each once, in the order written; read
 * again on every change, and when `members` arrives after a mention was typed. Nobody while `members` is unknown.
 */
function useMentionedOutside(editor: Editor, members: ReadonlySet<string> | undefined): readonly string[] {
  const [names, setNames] = useState<readonly string[]>(NOBODY)
  useEffect(() => {
    const read = () => {
      const found: string[] = []
      if (members) {
        // Each person once, by key: two people of one name are two.
        const seen = new Set<string>()
        editor.state.doc.descendants((node) => {
          if (node.type.name !== 'mention' && node.type.name !== 'urgentMention') return
          const pubkey = node.attrs.pubkey as string | null | undefined
          if (!pubkey || members.has(pubkey) || seen.has(pubkey)) return
          seen.add(pubkey)
          found.push(String(node.attrs.label ?? '').trim() || 'Someone')
        })
      }
      setNames((was) => (was.join('\n') === found.join('\n') ? was : found.length ? found : NOBODY))
    }
    read()
    editor.on('update', read)
    return () => {
      editor.off('update', read)
    }
  }, [editor, members])
  return names
}

/** "Juan Foley isn't in Leadership and won't see this." — or, for several, "Juan Foley and Ana Duarte aren't in…" (Peek's words, PRI-6). */
function outsideLine(names: readonly string[], who: string): string {
  if (names.length === 1) return `${names[0]} isn't in ${who} and won't see this.`
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} aren't in ${who} and won't see this.`
}

let fileCount = 0

/** The line that takes the box's place where nothing can be written: a lock and why. */
function ClosedLine({ reason, className }: { reason: ReactNode; className?: string }) {
  return (
    <Card fill="inset" className={cn('flex items-start gap-3 px-4 py-3', className)}>
      <IconLock size={16} stroke={1.5} className="mt-0.5 shrink-0 text-text-muted" aria-hidden />
      <p className="text-body-2 text-text-secondary">{reason}</p>
    </Card>
  )
}

export function CommentBox(props: CommentBoxProps) {
  const { closed, className } = props
  /*
    Closed from the start (an archived file, signed out), nothing is written here: the line alone, and no editor is
    built to say it. Once opened, the box keeps its editor through a close, so what was written comes back with it.
  */
  const [built, setBuilt] = useState(!closed)
  if (!closed && !built) setBuilt(true)
  if (closed && !built) return <ClosedLine reason={closed.reason} className={className} />
  return <OpenCommentBox {...props} />
}

function OpenCommentBox({
  people,
  references,
  referencesChanged,
  referenceIcon,
  insert = [],
  code = 'block',
  send,
  under,
  about,
  showsAtOnce = false,
  label,
  placeholder,
  draft,
  sendKey,
  edit,
  upload,
  accept,
  closed,
  referenceView,
  extensions = NO_EXTENSIONS,
  autoFocus,
  onSent,
  onRefused,
  marked,
  onEditor,
  top,
  readers,
  sendLabel,
  titled,
  className,
  reply = false,
}: CommentBoxProps) {
  const [files, setFiles] = useState<BoxFile[]>(edit?.files ?? [])
  const [sending, setSending] = useState(false)
  // The plain reason, never the relay's words (ONE-4).
  const [refused, setRefused] = useState<string | null>(edit?.refused ? refusalReason(edit.refused) : null)
  // What shows under the box, and what ✕ took off.
  const [reading, setReading] = useState<BoxUnderRead | undefined>(undefined)
  const [removed, setRemoved] = useState<ReadonlySet<string>>(() => new Set())
  const picker = useRef<HTMLInputElement>(null)
  const root = useRef<HTMLDivElement>(null)
  // The latest props, for callbacks made once.
  const latest = useRef({ edit, upload, draft, under })
  latest.current = { edit, upload, draft, under }
  const save = useRef<() => boolean>(() => false)

  const attachFiles = useCallback((picked: File[]): boolean => {
    const uploadOne = latest.current.upload
    if (!uploadOne || (latest.current.edit && !latest.current.edit.writesFiles)) return false
    for (const file of picked) {
      fileCount += 1
      const id = `file-${fileCount}`
      const card = { id, name: file.name, size: file.size, contentType: file.type }
      // Over the server's limit for its type: said on its card before anything uploads (Miky, 4 Nov).
      const over = tooLarge(file)
      if (over) {
        setFiles((all) => [...all, { ...card, state: 'failed', note: over }])
        continue
      }
      setFiles((all) => [...all, { ...card, state: 'uploading' }])
      const failed = (reason: unknown) => setFiles((all) => all.map((f) => (f.id === id ? { ...f, state: 'failed', note: uploadRefusal(reason, file) } : f)))
      uploadOne(file).then((answer) => {
        if (!answer.accepted) return failed(answer.reason)
        setFiles((all) => all.map((f) => (f.id === id ? { ...f, state: 'ready', value: answer.value } : f)))
      }, failed)
    }
    return true
  }, [])

  // An edit can add a file, in every app (Miky, 26 Oct, PEEKM-4) whose save writes it, but makes nobody urgent (CON-24); no upload, no File.
  const takesFiles = !!upload && (!edit || !!edit.writesFiles)
  const rows = insert.filter((c) => !(!takesFiles && c.key === commentBoxRows.file.key) && !(edit && c.key === commentBoxRows.urgent.key))
  // Back in the tab a send left to sign in from: those words go out again, so the box does not open with them too.
  // Only read here: a draw React throws away must not take them with it. They are taken as they are sent, below.
  const [openedAt] = useState(() => Date.now())
  const [resumed] = useState(() => (sendKey && !edit ? readHeldSends(sendKey, openedAt) : []))
  const opensWith = () => {
    const kept = draft?.read()
    return kept && resumed.some((body) => sameWords(kept, body)) ? undefined : kept
  }
  const { editor, hold } = useBoxEditor({ extensions, referenceView: referenceView ?? null }, edit?.body ?? opensWith(), {
    editable: !closed,
    editorProps: { attributes: { class: COMPOSE_EDITOR_CLASSES, role: 'textbox', 'aria-multiline': 'true', 'aria-label': label } },
  })
  // The editor's callbacks are made once, with the editor: they read this box's latest props through its hold.
  hold.current = { edit, titled, people, references, referencesChanged, referenceIcon, attach: attachFiles }

  // Titled or not, the lines are read again at once: the second line comes (or, in an empty box, goes) and the words with it.
  const titledNow = titled ? `${titled.title}|${titled.text}` : ''
  useEffect(() => {
    if (editor.isDestroyed) return
    if (!titledNow && editor.state.doc.childCount > 1 && isEmpty(editor)) editor.commands.clearContent(false)
    else editor.view.dispatch(editor.state.tr.setMeta(titledKey, titledNow))
  }, [editor, titledNow])
  // `/` reads its sections each time it opens, from this one array: refilled every render, so a row that
  // comes or goes with `upload`, `insert` or `code` after the box opened is offered as it is now.
  hold.sections.splice(0, hold.sections.length, formatSection(code), ...(rows.length > 0 ? [{ label: 'Insert', commands: rows }] : []))

  // The bar down the text's left edge, while an urgent mention or the app's own mark is in the box.
  const [marking, setMarking] = useState(false)
  const markedBy = useRef(marked)
  markedBy.current = marked
  // Before paint: an edit or a draft opening with an urgent mention draws its bar in its first frame.
  useLayoutEffect(() => {
    const read = () => setMarking(holdsUrgent(editor) || !!markedBy.current?.(editor))
    read()
    editor.on('update', read)
    return () => {
      editor.off('update', read)
    }
  }, [editor])

  // The people mentioned whom `readers` leaves out, said in the box's top row as it is typed in.
  const outside = useMentionedOutside(editor, readers?.members)
  const outsideRow =
    readers && outside.length > 0 ? (
      // Said as it appears, to someone who cannot see it come.
      <p role="status" className="text-caption text-text-secondary">
        {outsideLine(outside, readers.name)}
      </p>
    ) : undefined

  const handOut = useRef(onEditor)
  handOut.current = onEditor
  useEffect(() => {
    handOut.current?.(editor)
    return () => handOut.current?.(null)
  }, [editor])

  // Whether the edit's words are gone: Save waits for something to save, and a refusal says the changes are in the box only while they are.
  const editing = !!edit
  const [wordless, setWordless] = useState(() => editing && !!editor && isEmpty(editor))
  useEffect(() => {
    if (!editor || !editing) return
    const read = () => setWordless(isEmpty(editor))
    read()
    editor.on('update', read)
    return () => {
      editor.off('update', read)
    }
  }, [editor, editing])

  // Sends not answered yet. While there is one, the box emptied by Send keeps the sent words in its draft, so a tab
  // that goes away before the answer (to sign in, closed) finds them in the box again (PEEKS-18).
  // Words about to be sent again count from the start: the box opened without them, and their draft stays.
  const unanswered = useRef(resumed.length)

  // Drafts: every change is kept, and an empty box is no draft.
  useEffect(() => {
    if (!editor || edit) return
    const keep = () => {
      const kept = latest.current.draft
      if (!kept) return
      if (isEmpty(editor)) {
        if (unanswered.current === 0) kept.clear()
      } else kept.write(editor.getJSON())
    }
    editor.on('update', keep)
    return () => {
      editor.off('update', keep)
    }
  }, [editor, edit])

  // What shows under the box, read on every change and whenever the app's answers change.
  const reads = !!under
  useEffect(() => {
    if (!editor || !reads) {
      setReading(undefined)
      return
    }
    const read = () => {
      const now = latest.current.under?.read(editor.getJSON())
      setReading(now)
      setRemoved((was) => stillNamed(was, now?.names ?? []))
    }
    read()
    editor.on('update', read)
    const unsubscribe = latest.current.under?.changed?.(read)
    return () => {
      editor.off('update', read)
      unsubscribe?.()
    }
  }, [editor, reads])

  // What goes with a send or a save: read from what is sent, minus what ✕ took off.
  const underOf = useCallback(
    (body: JSONContent): BoxSentUnder => {
      const card = latest.current.under?.read(body).card?.value
      return card && !removed.has(card) ? { card } : {}
    },
    [removed],
  )

  useEffect(() => {
    editor?.setEditable(!closed && !sending)
  }, [editor, closed, sending])

  useEffect(() => {
    if (!editor || !(autoFocus || edit)) return
    const frame = requestAnimationFrame(() => focusAfterLastWord(editor))
    return () => cancelAnimationFrame(frame)
    // Once, as the box opens.
  }, [editor])

  // At a thread's foot in a ConversationLayout: the caret, each time the thread opens, with no scroll to it.
  const caret = useContext(caretOnOpen)
  useEffect(() => {
    if (!editor || !caret) return
    const frame = requestAnimationFrame(() => focusAfterLastWord(editor, { scrollIntoView: false }))
    return () => cancelAnimationFrame(frame)
  }, [editor, caret])

  // `/` → File asks for a file the way the paperclip does.
  useEffect(() => {
    const box = root.current
    if (!box || !takesFiles) return
    const ask = () => picker.current?.click()
    box.addEventListener(ATTACH_EVENT, ask)
    return () => box.removeEventListener(ATTACH_EVENT, ask)
  }, [takesFiles])

  const uploading = files.some((f) => f.state === 'uploading')
  // A file that did not upload holds Send until its ✕ takes it off, so it is never sent without it unnoticed.
  const failed = files.filter((f) => f.state === 'failed').length
  const ready = files.some((f) => f.state === 'ready')

  // In a ConversationLayout's box: the reader's own comment brings the comments down to it as it is drawn.
  const layout = useContext(sendsInLayout)
  const go = useCallback(
    /** Sends what the box holds, or `again`: words a send cut short by a trip to sign in, sent again by themselves. */
    (ed: Editor, again?: JSONContent): boolean => {
      layout?.sending()
      const body = again ?? ed.getJSON()
      const sent = again ? [] : files.filter((f) => f.state === 'ready')
      const sentUnder = underOf(body)
      setRefused(null)
      // Unanswered: in the draft until the answer, and kept for this tab (PEEKS-18). Not kept: a send with files, whose
      // files would not go with it, and one already sent again, which gets one try; their words wait in the box.
      unanswered.current += 1
      const held = sendKey && !again && sent.length === 0 ? holdSend(sendKey, body) : undefined
      const answered = (answer: Promise<SendAnswer>) =>
        answer
          .catch((reason: unknown): SendAnswer => ({ accepted: false, reason }))
          .then((answer) => {
            unanswered.current -= 1
            releaseSend(held)
            return answer
          })
      // Sent: the draft goes, unless it holds words written since.
      const sentFromDraft = () => {
        const kept = draft?.read()
        if (!kept || sameWords(kept, body)) draft?.clear()
      }
      // Refused: the words back in the box, above anything written since.
      const putBack = () => {
        if (isEmpty(ed)) ed.commands.setContent(body)
        else ed.commands.insertContentAt(0, body.content ?? [])
        ed.commands.focus('end')
      }
      if (showsAtOnce) {
        // Shown at once: the box empties now (the send box clears it); a refusal puts the words back above anything written since,
        // and what ✕ took off with them.
        const took = removed
        if (!again) setFiles((all) => all.filter((f) => f.state !== 'ready'))
        onSent?.(body, sent, sentUnder)
        void answered(send(body, sent, sentUnder)).then((answer) => {
          if (answer.accepted) return sentFromDraft()
          layout?.refused()
          onRefused?.()
          if (ed.isDestroyed) {
            // The box went away before the answer: the words wait in its draft.
            draft?.write(body)
            return
          }
          putBack()
          setRemoved((now) => new Set([...now, ...took]))
          setFiles((all) => [...sent, ...all])
          setRefused(sendRefusal(answer.reason, reply))
        })
        return true
      }
      // Held: the words stay, shut, until the relay answers.
      setSending(true)
      void answered(send(body, sent, sentUnder)).then((answer) => {
        setSending(false)
        if (!answer.accepted) {
          layout?.refused()
          if (again && !ed.isDestroyed) putBack()
          setRefused(sendRefusal(answer.reason, reply))
          return
        }
        if (!again && !ed.isDestroyed) ed.commands.clearContent(true)
        setRemoved(new Set())
        setFiles((all) => all.filter((f) => !sent.includes(f)))
        sentFromDraft()
        onSent?.(body, sent, sentUnder)
      })
      return false
    },
    [files, removed, underOf, showsAtOnce, send, draft, sendKey, onSent, onRefused, layout, reply],
  )

  // Back in the tab a send left to sign in from: it goes out once, by itself (Miky, 22 Dec 2026).
  const resend = useRef(resumed.length)
  useEffect(() => {
    if (resend.current === 0 || !sendKey || !editor || editor.isDestroyed) return
    unanswered.current -= resend.current
    resend.current = 0
    // As of the draw that read them: words that box opened without are sent, even if their ten minutes ended since.
    for (const body of takeHeldSends(sendKey, openedAt)) go(editor, body)
  }, [editor, go, sendKey, openedAt])

  // An edit holding nothing, no words and no file, cannot be saved: Save is off, and nothing is said (Miky, 4 Nov). One
  // emptied of its words that keeps a file is saved, in every app.
  const holdsNothing = !!edit && wordless && files.length === 0
  save.current = () => {
    if (!editor || !edit || sending || uploading || failed > 0 || (isEmpty(editor) && files.length === 0)) return true
    setRefused(null)
    setSending(true)
    const body = editor.getJSON()
    void edit
      .onSave(body, files, underOf(body))
      .catch((reason: unknown): SendAnswer => ({ accepted: false, reason }))
      .then((answer) => {
        setSending(false)
        if (!answer.accepted) setRefused(refusalReason(answer.reason))
      })
    return true
  }

  // Enter and Ctrl/Cmd+Enter save an edit; the send box wires them itself.
  useEffect(() => {
    if (!editor || !edit) return
    const storage = (editor.storage as unknown as { composeKeys?: { send: (() => boolean) | null } }).composeKeys
    if (!storage) return
    storage.send = () => save.current()
    return () => {
      storage.send = null
    }
  }, [editor, edit])

  if (closed) return <ClosedLine reason={closed.reason} className={className} />

  const fileCards =
    files.length > 0 ? (
      <>
        {files.map((f) => (
          <AttachmentCard
            key={f.id}
            pending
            name={f.name}
            size={f.size}
            contentType={f.contentType}
            state={f.state}
            note={f.note}
            onRemove={() => setFiles((all) => all.filter((one) => one !== f))}
          />
        ))}
      </>
    ) : undefined

  // In the box, under the text with the files (Katerina, 29 Oct: "the file's ✕ and inside the box"): the files, then
  // the card with its ✕ and the live parts on a line of their own (none in an edit, which carries none). On the files'
  // fill, the card's values as words until it is sent (`inTheBox`).
  const card = reading?.card && !removed.has(reading.card.value) ? reading.card : undefined
  const parts = edit ? [] : (reading?.parts ?? [])
  const attached =
    card || parts.length > 0 ? (
      <>
        {fileCards}
        <inTheBox.Provider value>
          {/* min-w-0: a card with a long title would otherwise be as wide as its title, past the box's edge (29 Oct). */}
          <div data-box-under className="flex min-w-0 basis-full flex-col gap-2">
            {card && <AttachedCard onRemove={() => setRemoved((was) => new Set([...was, card.value]))}>{card.view}</AttachedCard>}
            {parts.map((part) => (
              <Fragment key={part.key}>{part.view}</Fragment>
            ))}
          </div>
        </inTheBox.Provider>
      </>
    ) : (
      fileCards
    )

  const refusedLine = refused && (
    <FieldLine tone="error">
      {edit ? `Not saved: ${refused}.${holdsNothing ? '' : ' Your changes are still in the box.'}` : `Not sent: ${refused}. Your text is back in the box.`}
    </FieldLine>
  )

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    const dropped = Array.from(event.dataTransfer?.files ?? [])
    if (dropped.length === 0 || !takesFiles) return
    event.preventDefault()
    attachFiles(dropped)
  }

  const fileLines = (
    <>
      {uploading && !sending && <FieldLine>Uploading… {edit ? 'Save' : 'Send'} waits for the file.</FieldLine>}
      {failed > 0 && !uploading && !sending && (
        <FieldLine>
          {failed === 1 ? 'Remove the file that did not upload' : 'Remove the files that did not upload'} to {edit ? 'save' : 'send'}.
        </FieldLine>
      )}
    </>
  )

  if (edit) {
    // No paperclip: the edit box shows only its keys (Decided 2026-10-17); a file comes by `/` → Upload, a paste or a drop.
    return (
      <div ref={root} className={cn('flex flex-col gap-1', className)} onDragOver={takesFiles ? (e) => e.preventDefault() : undefined} onDrop={onDrop}>
        <BoxFrame
          editor={editor}
          marked={marking}
          // The same strip as the send box: writing and editing work the same way (Katerina, 21 Oct).
          selection={{ link: true }}
          ring={false}
          attachments={attached}
          top={outsideRow}
          className={cn(sending && '[&_.ProseMirror]:text-text-muted')}
          footer={
            // No keys written under the edit box: Cancel and Save say it (Katerina, 1 November).
            <div className="flex items-center justify-end gap-2">
              <div className="flex shrink-0 items-center gap-2">
                <Button variant="outlined" size="small" onClick={edit.onCancel}>
                  Cancel
                </Button>
                <Button variant="primary" size="small" disabled={uploading || failed > 0 || sending || holdsNothing} onClick={() => save.current()}>
                  Save
                </Button>
              </div>
            </div>
          }
        />
        {takesFiles && <FilePicker ref={picker} multiple accept={accept} onPick={attachFiles} />}
        {sending && <FieldLine>Saving…</FieldLine>}
        {fileLines}
        {refusedLine}
      </div>
    )
  }

  return (
    <div ref={root} className={cn('flex flex-col gap-1', className)} onDragOver={upload ? (e) => e.preventDefault() : undefined} onDrop={onDrop}>
      {about && (
        // The whole strip, its ✕ in it, on the inset fill the closed box's line has (Katerina, 3 November: B); 8px above
        // the box with the column's 4px. 36px tall with or without ✕, so the box does not move when an app offers none.
        <Card data-box-about fill="inset" className="mb-1 flex min-h-9 items-center gap-2 py-1 pl-3 pr-1">
          <div className="min-w-0 flex-1">{about.view}</div>
          {about.remove && (
            <IconButton tooltip={about.remove.label} aria-label={about.remove.label} onClick={about.remove.onRemove}>
              <IconX size={16} stroke={1.5} />
            </IconButton>
          )}
        </Card>
      )}
      <SendBox
        editor={editor}
        onSend={go}
        // Titled, each empty line says what it is for: the box's one placeholder would say it twice.
        placeholder={titled ? null : placeholder}
        top={
          top && outsideRow ? (
            <div className="flex flex-col gap-2">
              {top}
              {outsideRow}
            </div>
          ) : (
            (outsideRow ?? top)
          )
        }
        sendLabel={sendLabel}
        tools={
          upload ? (
            <ToolbarButton tooltip="Attach a file" aria-label="Attach a file" disabled={sending} onClick={() => picker.current?.click()}>
              <IconPaperclip size={16} stroke={1.5} />
            </ToolbarButton>
          ) : undefined
        }
        attachments={attached}
        ready={ready}
        marked={marking}
        holding={uploading || failed > 0 || sending}
        selection={{ link: true }}
        className={cn(sending && '[&_[data-composer-editor]]:text-text-muted')}
      />
      {upload && <FilePicker ref={picker} multiple accept={accept} onPick={attachFiles} />}
      {sending && <FieldLine>Sending…</FieldLine>}
      {fileLines}
      {refusedLine}
    </div>
  )
}
