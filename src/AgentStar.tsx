import { IconSparkles } from '@tabler/icons-react'
import type { AgentOf } from './Avatar'
import { cn } from './cn'
import { PreviewCard } from './PreviewCard'
import { WithTooltip } from './Tooltip'

/**
 * The ✦ after a person's name where their agent wrote or changed it (concept/agent-as-its-person, 9 Dec). The name is
 * the person's; the star says their agent did it, and pointing at it names the agent — with the change's why, when it
 * has one, in a preview card rather than a one-line tooltip.
 *
 * Two glyphs for Miky to pick between on the prototype: the text star `✦` and the kit's sparkles (`IconSparkles`,
 * which ⌘K already draws for a question).
 *
 * Where no face is drawn (a history sentence, "written by", a reaction's tooltip) the star alone carries it.
 */
export interface AgentStarProps {
  agent: AgentOf
  glyph?: 'star' | 'sparkles'
  className?: string
}

export function AgentStar({ agent, glyph = 'sparkles', className }: AgentStarProps) {
  const mark = (
    <span className={cn('inline-flex items-center text-text-secondary', className)}>
      {glyph === 'sparkles' ? <IconSparkles size={13} stroke={1.75} aria-hidden /> : <span aria-hidden>✦</span>}
      <span className="sr-only">, by {agent.name}</span>
    </span>
  )
  if (agent.why)
    return (
      <PreviewCard
        side="top"
        openOnTap
        wrapperClassName="inline-flex"
        content={
          <div className="flex max-w-[280px] flex-col gap-1 p-3">
            <span className="text-body-2-strong text-text-primary">{agent.name}</span>
            <span className="text-body-2 text-text-secondary">{agent.why}</span>
          </div>
        }
      >
        {mark}
      </PreviewCard>
    )
  return (
    <WithTooltip inline label={agent.name}>
      {mark}
    </WithTooltip>
  )
}

/** A person's name with the ✦ after it when their agent did this: what every row by a person's agent reads. */
export function NameWithAgent({ name, agent, glyph, className }: { name: string; agent?: AgentOf; glyph?: 'star' | 'sparkles'; className?: string }) {
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1', className)}>
      <span className="truncate">{name}</span>
      {agent && <AgentStar agent={agent} glyph={glyph} />}
    </span>
  )
}
