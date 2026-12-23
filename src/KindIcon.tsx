import { IconBox, IconFile, IconFileSpark, IconHash, IconListDetails, IconMessage, IconTarget } from '@tabler/icons-react'
import { cn } from './cn'

/**
 * What a thing is, as the apps name it: an initiative, a project, an issue,
 * another app's file, or a message.
 *
 * The one part that names Estiva's own kinds of thing (Katerina, 8 October):
 * every app draws the same icon for the same kind, so the table lives here once
 * instead of in each app.
 *
 * `topic` is the code's name for an initiative, the word every app shows since
 * 16 November. It wears ◎, as Peek's rail and rows do (Katerina, 18 November);
 * until then it was the dashed circle.
 *
 * `space` is the code's name for a team's topic, which wears # (Katerina, 16 November: one icon per kind). It is the
 * same kind of file as an initiative: the team's own list marks it, so only the app can say which one a file is
 * (`isSpace` in `linkStateFrom`), never `thingKindOf`.
 *
 * `artifact` is a page an AI made and saved (TYPES.md `osnova.artifact`), told
 * from a document at a glance by its spark (the approved Artifact prototype,
 * Miky, 16 December).
 */
export type ThingKind = 'topic' | 'space' | 'project' | 'issue' | 'file' | 'message' | 'artifact'

const ICONS = {
  topic: IconTarget,
  space: IconHash,
  project: IconBox,
  issue: IconListDetails,
  file: IconFile,
  message: IconMessage,
  artifact: IconFileSpark,
} satisfies Record<ThingKind, unknown>

/*
  The event kinds behind them (SPEC §6.7 and each app's manifest). Numbers
  rather than an import: this package depends on no protocol code.
*/
const KIND_MESSAGE = 9
const KIND_CHANNEL = 39000
const KIND_BARE_FILE = 30840
const KIND_PROJECT = 30850
const KIND_ISSUE = 30851
const KIND_NAMED_FILE = 30852
const ARTIFACT_TYPE = 'osnova.artifact'

/**
 * The kind of thing behind an event kind: a message is a message, a channel or
 * a bare file is a topic, a project and an issue are themselves, a named file
 * whose type is `osnova.artifact` is an Artifact, and anything else is another
 * app's file. Every named type shares `30852`, so only its type (a file's `k`,
 * interop's `namedType`) tells an Artifact from a signal.
 */
export function thingKindOf(eventKind: number | undefined, namedType?: string): ThingKind {
  if (eventKind === KIND_NAMED_FILE && namedType === ARTIFACT_TYPE) return 'artifact'
  if (eventKind === KIND_MESSAGE) return 'message'
  if (eventKind === KIND_CHANNEL || eventKind === KIND_BARE_FILE) return 'topic'
  if (eventKind === KIND_PROJECT) return 'project'
  if (eventKind === KIND_ISSUE) return 'issue'
  return 'file'
}

export interface KindIconProps {
  kind: ThingKind
  /** 16 in a row or a list; 14 inside a chip. Default 16. */
  size?: 14 | 16
  /**
   * `secondary`: the quieter grey a list row's icon wears. `inherit`: the ink
   * of what holds it — a chip, a selected row. Default `secondary`.
   */
  tone?: 'secondary' | 'inherit'
  /** Space and position only. */
  className?: string
}

const TONE_CLASSES = { secondary: 'text-text-secondary', inherit: '' } as const

/** The icon before a thing's name that says what kind of thing it is. */
export function KindIcon({ kind, size = 16, tone = 'secondary', className }: KindIconProps) {
  const Icon = ICONS[kind]
  return <Icon size={size} stroke={1.5} className={cn('shrink-0', TONE_CLASSES[tone], className)} aria-hidden />
}
