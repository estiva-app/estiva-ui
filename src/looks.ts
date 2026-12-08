/**
 * Looks two or more parts share, written once (UIG-25).
 *
 * A look typed again by hand draws the same today and drifts the day one of
 * them changes: nothing fails, one screen just looks slightly off. So a look
 * more than one part wears lives here, and each part takes it from here. The
 * lint that finds a copied look reads a class list wherever it is written; a
 * constant of classes ends in `_CLASSES`, so it is read as one.
 *
 * Only looks — colour, text, border, corner, shadow. Where a part sits and how
 * much room it takes stay in the part.
 */

/**
 * A field's box: TextInput and Textarea. The hairline strengthens on hover — of the box, or of anywhere in the `Field` around it, label included, so the field is one thing under the pointer (Katerina, 28 September) — and not while switched off: a label passes its hover to its box, switched off or not (FIELD_DISABLED_CLASSES holds it back). Focus outranks it, so a focused field keeps its colour under the pointer.
 */
export const FIELD_BOX_CLASSES = 'bg-bg-field border border-border-field shadow-field hover:border-border-strong group-hover/field:border-border-strong focus:border-border-focus group-hover/field:focus:border-border-focus rounded-lg'

/** What a field's words look like, typed or waiting: TextInput, Textarea and Select. */
export const FIELD_TEXT_CLASSES = 'text-text-primary placeholder:text-text-muted'

/** A field that cannot be used: TextInput, Textarea and Select. */
export const FIELD_DISABLED_CLASSES = 'disabled:pointer-events-none disabled:bg-bg-disabled disabled:text-text-disabled disabled:border-border-field group-hover/field:disabled:border-border-field'

/** The ring a focused field wears in Signal: TextInput and Textarea. */
export const FIELD_FOCUS_RING_CLASSES = 'signal:transition-shadow signal:focus:shadow-focus-ring'

/** A field's two sizes, its padding and its words: TextInput, Textarea (default only) and Select. The small one is the small Select's trigger. */
export const FIELD_SIZE_CLASSES = {
  default: 'px-3 py-2 text-input-value',
  small: 'h-6 min-h-6 px-2 text-caption',
} as const

/** The box around an input that sits inside it, before its focus look: SearchInput and ChipInput. */
export const FIELD_SHELL_CLASSES = 'bg-bg-field border border-border-field shadow-field hover:border-border-strong group-hover/field:border-border-strong rounded-lg transition-colors'

/** That box focused, while what is typed in it has the focus: the focus border, held under the pointer, and Signal's ring. ChipInput and DocumentField. */
export const FIELD_SHELL_FOCUS_CLASSES = 'focus-within:border-border-focus focus-within:hover:border-border-focus group-hover/field:focus-within:border-border-focus signal:transition-shadow signal:focus-within:shadow-focus-ring'

/** A panel that floats over the page: Menu's panel and Tooltip. */
export const FLOATING_SURFACE_CLASSES = 'rounded-lg border border-border-default bg-bg-elevated shadow-lg'

/** A count beside a label, in the muted colour: NavItem's number and SectionHeader's `count`. */
export const COUNT_TEXT_CLASSES = 'font-mono text-caption tabular-nums text-text-muted'

/** A chip's words: Chip's label and Reaction's count. */
export const CHIP_TEXT_CLASSES = 'text-chip signal:font-mono signal:text-small signal:font-semibold signal:tabular-nums'

/**
 * The time of something a person said: one line, and in Signal the mono micro-type with even digits, as Peek's
 * conversation draws a message's time (its MetaText). Only there: words a person wrote, and the latest conversation
 * (Katerina, 29 Oct); "Updated" and other times keep the text's own type.
 */
export const TIME_CLASSES = 'whitespace-nowrap signal:font-mono signal:text-small signal:tracking-wide signal:tabular-nums'

/** Small secondary words that turn mono under signal: Kbd's key, CommandPalette's footer and MembersPill's count. */
export const MONO_CAPTION_CLASSES = 'text-caption text-text-secondary signal:font-mono signal:text-small'

/** Words typed straight into an input with no box of its own: SearchInput and ChipInput. */
export const BARE_INPUT_CLASSES = 'bg-transparent text-text-primary placeholder:text-text-muted outline-none'

/** A sidebar row's shape and its words at rest, brightening under the pointer: NavItem, and SectionHeader's `row` (a folder among rows). */
// 8px corners, a MenuItem row's (Katerina, 2 October).
export const SIDEBAR_ROW_CLASSES = 'rounded-lg transition-colors'
/** A row that is one control, a tick box's or a radio's: it fills under the pointer while it can be chosen. */
export const CHOICE_ROW_HOVER_CLASSES = 'cursor-pointer hover:bg-bg-hover'
export const SIDEBAR_ROW_TEXT_CLASSES = 'text-text-secondary hover:text-text-primary'

/** A quiet icon control: secondary, brightening on a hover fill — IconButton's `muted`. */
export const MUTED_CONTROL_CLASSES = 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'

/** A control that opens a menu: a hover fill, held while its menu is up — PersonTrigger's row, and a ContainerHeader title with a menu. */
export const MENU_TRIGGER_CLASSES = 'cursor-pointer rounded-md transition-colors hover:bg-bg-hover data-[popup-open]:bg-bg-hover'

/**
 * A column that folds sideways, as Peek's rail did (Katerina, 31 October: one fold in every app): 300ms, none under
 * prefers-reduced-motion. Folded, it fades and is then hidden, so nothing in it can be seen once it has gone; with
 * the `transition-[…]` naming `opacity` and `visibility`. AppShell's navigation, and ListColumn closing with it.
 */
export const FOLD_MOTION_CLASSES = 'duration-300 ease-in-out motion-reduce:transition-none'
export const FOLDED_CLASSES = 'invisible opacity-0'
export const UNFOLDED_CLASSES = 'visible opacity-100'

/**
 * A panel that slides open and shut on Base UI's Collapsible: Base UI measures
 * it and writes its height to a variable, `auto` again once the slide ends, and
 * the panel is 0 high on its opening and closing frames. None under
 * prefers-reduced-motion. CollapsibleSection's rows, and the rows under a NavItem.
 */
export const COLLAPSIBLE_PANEL_CLASSES = 'h-[var(--collapsible-panel-height)] overflow-hidden transition-[height] duration-150 ease-out motion-reduce:transition-none data-[starting-style]:h-0 data-[ending-style]:h-0'

/**
 * The box a message or a comment is written in: Peek's writing box (its
 * `looks.ts`, Katerina 24 September), moved with the comment box. Inset, a hairline,
 * 12px in, 16px between the text and the row under it; the focus ring in Signal.
 */
// A field's fill and edge, as every field has (Katerina, 31 October: the comment box is a field, and every field has its fill).
export const WRITING_BOX_CLASSES = 'relative bg-bg-field border border-border-field rounded-lg p-3 flex flex-col gap-4'

/**
 * Selected words in an editor: the selected thing's fill, the colour the selection strip's kept selection paints
 * while its link field has the focus (`KeptSelection`), so the words look the same selected and kept. Peek's
 * composer rule (PEE-19), moved into every editor: the comment box, the document editor and InlineText.
 */
export const EDITOR_SELECTION_CLASSES = 'selection:bg-bg-selected'

/** The keys under the send box, in words: "Enter to send · Shift+Enter new line". One line, cut when the room runs out; no key caps. The edit box writes none (Katerina, 1 November). */
export const BOX_HINT_CLASSES = 'min-w-0 truncate select-none text-caption text-text-muted signal:font-mono signal:text-menu signal:font-normal signal:tracking-wider'

/** Signal's focus ring (the glow) on the send box, as on every field. The edit box has no glow and no accent edge (Katerina, 31 October, 1 November). */
export const WRITING_RING_CLASSES = 'signal:transition-shadow signal:focus-within:border-border-focus signal:focus-within:shadow-focus-ring'

/** The 36px tile a file's type sits in: AttachmentCard's, and a link's kind in LinkRow, LinkCard and PartCard (Katerina, 29 Oct). */
export const TYPE_TILE_CLASSES = 'size-9 rounded-md bg-bg-active flex items-center justify-center shrink-0 text-text-secondary'


/** The bar down a quoted part's left edge: PartCard's blocks, and (proposal) a card's latest conversation. */
export const QUOTE_BAR_CLASSES = 'border-l-2 border-border-default pl-3'

/**
 * A link in text: the link icon before its words, in the link's colour and at the text's size, and one underline
 * under the icon and the words together, as Slack draws one, so it never reads as a chip (Katerina, 29 Oct: "icon
 * before but also underlined", "I want the icon to be underlined as well like Slack does"). A chip of an Estiva thing
 * starts with its kind's icon instead and wears none of this.
 *
 * The browser's underline (`text-decoration`) skips an icon, so the line is the link's own background instead: 1px of
 * its colour along the bottom of each line it runs over. Tabler's `link` is drawn as a mask on `::before`, so it takes
 * the link's colour and nothing is added to what is saved or copied. `Link`'s `text` look is this, and so are the
 * editors' links (`LINK_CLASS`).
 */
/** The line a link in text draws under everything in it, icon included: its own 1px background, since text-decoration skips an icon. */
export const LINK_UNDERLINE_CLASSES = 'no-underline bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_1px] bg-bottom bg-no-repeat'

export const WEB_LINK_CLASSES = `${LINK_UNDERLINE_CLASSES} before:content-[''] before:inline-block before:size-[1em] before:mr-0.5 before:align-[-0.125em] before:bg-current before:[mask:url(data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.75%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M9%2015l6%20-6%27%2F%3E%3Cpath%20d%3D%27M11%206l.463%20-.536a5%205%200%200%201%207.071%207.072l-.534%20.464%27%2F%3E%3Cpath%20d%3D%27M13%2018l-.397%20.534a5.068%205.068%200%200%201%20-7.127%200a4.972%204.972%200%200%201%200%20-7.071l.524%20-.463%27%2F%3E%3C%2Fsvg%3E)_center/contain_no-repeat]`
