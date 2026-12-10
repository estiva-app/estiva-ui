import { useState, type ReactNode } from 'react'
import { IconMoodPlus, IconSparkles } from '@tabler/icons-react'
import type { AgentOf } from './Avatar'
import { cn } from './cn'
import { IconButton } from './IconButton'
import { Popover } from './Popover'
import { Reaction } from './Reaction'
import { ReactionPicker, type ReactionOption } from './ReactionPicker'
import { WithTooltip } from './Tooltip'

/**
 * The one reaction row every app draws under a comment or a chat line, from
 * the approved prototype (`concept/comments-everywhere`, Miky 17 October):
 * `Reaction` pills in the order they were first chosen, each saying who
 * reacted on hover, then the add button with `ReactionPicker`. Nobody reacted:
 * no row; the add button sits with the other actions (`AddReactionButton`).
 *
 * What a reaction writes and how reactions are counted stay in
 * `@estiva-app/conversation` (SPEC §6.6): its `groupReactions` answers the
 * `reactions` this takes, and its `REACTION_EMOJI` the five `options`.
 *
 * why: https://github.com/estiva-app/estiva-docs/blob/main/decisions/every-app-writes-and-reacts-with-one-shared-box.md
 */

/** One emoji on one target, and who put it there, in the order they reacted. */
export interface ReactionCount {
  emoji: string
  by: readonly string[]
}

/** Names past this many are counted, not listed. */
const NAMED = 8

const meaningOf = (options: readonly ReactionOption[], emoji: string) => options.find((o) => o.emoji === emoji)?.label ?? emoji

/** Each name "who reacted" says, in order, with the words before it; the first starts with a capital. */
function namesOf(reaction: ReactionCount, nameOf: (id: string) => string, viewer?: string): { id?: string; text: string; before: string }[] {
  const others = reaction.by.filter((id) => id !== viewer)
  const you = viewer !== undefined && reaction.by.includes(viewer)
  const named = others.slice(0, you ? NAMED - 1 : NAMED)
  const rest = others.length - named.length
  const names: { id?: string; text: string }[] = [...named.map((id) => ({ id, text: nameOf(id) })), ...(rest > 0 ? [{ text: `${rest} more` }] : []), ...(you ? [{ text: 'you' }] : [])]
  return names.map((n, i) => ({
    ...n,
    text: i === 0 ? `${n.text.charAt(0).toUpperCase()}${n.text.slice(1)}` : n.text,
    before: i === 0 ? '' : i === names.length - 1 ? ' and ' : ', ',
  }))
}

/** "Person one, Person two and you reacted with Makes sense". */
export function whoReacted(reaction: ReactionCount, nameOf: (id: string) => string, options: readonly ReactionOption[], viewer?: string): string {
  if (reaction.by.length === 0) return ''
  return `${namesOf(reaction, nameOf, viewer)
    .map((n) => n.before + n.text)
    .join('')} reacted with ${meaningOf(options, reaction.emoji)}`
}

/**
 * `whoReacted` as the tooltip draws it: a reactor who is a person's agent is named as the person with the sparkles
 * after the name, as on every face and name their agent wrote (Miky, 10 December, WHA-4). With no such reactor, the
 * same words.
 * why: https://github.com/estiva-app/estiva-docs/blob/main/decisions/a-persons-agent-is-with-them-wherever-they-are-and-is-never-a-member-beside-them.md
 */
function whoReactedLabel(reaction: ReactionCount, nameOf: (id: string) => string, options: readonly ReactionOption[], viewer?: string, agentOf?: (id: string) => AgentOf | undefined): ReactNode {
  const names = namesOf(reaction, nameOf, viewer).map((n) => ({ ...n, agent: n.id === undefined ? undefined : agentOf?.(n.id) }))
  if (!names.some((n) => n.agent)) return whoReacted(reaction, nameOf, options, viewer)
  return (
    <span>
      {names.map((n, i) => (
        <span key={i}>
          {n.before}
          {n.agent ? (
            <span className="inline-flex items-center gap-0.5">
              {n.text}
              <IconSparkles size={12} stroke={1.75} aria-hidden />
              <span className="sr-only">, by {n.agent.name}</span>
            </span>
          ) : (
            n.text
          )}
        </span>
      ))}
      {` reacted with ${meaningOf(options, reaction.emoji)}`}
    </span>
  )
}

export interface AddReactionButtonProps {
  /** The emoji offered, each named. */
  options: readonly ReactionOption[]
  onPick: (emoji: string) => void
  className?: string
}

/** The add button: `ReactionPicker` opens over it. */
export function AddReactionButton({ options, onPick, className }: AddReactionButtonProps) {
  const [picking, setPicking] = useState(false)
  return (
    <Popover
      open={picking}
      onOpenChange={setPicking}
      side="top"
      align="left"
      ariaLabel="Add a reaction"
      contentClassName="p-1"
      // As wide as its strip: a panel's 180px is a menu's, and left 24px empty right of the emoji (Katerina, 29 Oct).
      // SelectionToolbar's and Peek's quick menu's panels do the same.
      className={cn('w-auto min-w-0', className)}
      trigger={
        <IconButton variant="muted" tooltip="Add a reaction" aria-label="Add a reaction">
          <IconMoodPlus size={16} stroke={1.5} />
        </IconButton>
      }
    >
      <ReactionPicker
        options={[...options]}
        surface={false}
        onSelect={(emoji) => {
          setPicking(false)
          onPick(emoji)
        }}
      />
    </Popover>
  )
}

export interface ReactionRowProps {
  /** Each emoji and who chose it, in the order first chosen. An emoji nobody holds is not drawn. */
  reactions: readonly ReactionCount[]
  /** The emoji offered, each named; also what a pill's name is read from. */
  options: readonly ReactionOption[]
  /** A reactor's name, as "who reacted" says it. */
  nameOf: (id: string) => string
  /** Who is looking: their pills are lit, and "who reacted" says "you". */
  viewer?: string
  /** The agent behind a reactor drawn as its person: "who reacted" draws the sparkles after that name. */
  agentOf?: (id: string) => AgentOf | undefined
  /**
   * Your reaction on or off. Absent, the row only shows (read-only, signed out). In a `ConversationCard`, answering
   * with what the relay said lets the card say why a refused one did not go through.
   */
  onToggle?: (emoji: string) => void | Promise<ReactionAnswer | void>
  className?: string
}

/** What the relay said about a reaction; `reason` as it came, said in plain words by the card. */
export type ReactionAnswer = { accepted: true } | { accepted: false; reason: unknown }

export function ReactionRow({ reactions, options, nameOf, viewer, agentOf, onToggle, className }: ReactionRowProps) {
  const shown = reactions.filter((r) => r.by.length > 0)
  if (shown.length === 0) return null
  return (
    <div data-reaction-row className={cn('flex flex-wrap items-center gap-1', className)}>
      {shown.map((r) => (
        <WithTooltip key={r.emoji} label={whoReactedLabel(r, nameOf, options, viewer, agentOf)}>
          <Reaction
            emoji={r.emoji}
            count={r.by.length}
            pressed={viewer !== undefined && r.by.includes(viewer)}
            disabled={!onToggle}
            aria-label={`${meaningOf(options, r.emoji)}, ${r.by.length}`}
            onClick={() => onToggle?.(r.emoji)}
          />
        </WithTooltip>
      ))}
      {onToggle && <AddReactionButton options={options} onPick={onToggle} />}
    </div>
  )
}
