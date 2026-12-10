import { IconSparkles } from '@tabler/icons-react'
import type { AgentOf } from './Avatar'
import { cn } from './cn'
import { PreviewCard } from './PreviewCard'

/**
 * The sparkles after a person's name where their agent wrote or changed it (Miky's pick, 9 December: the same sparkles
 * as on the face). The name is the person's; the sparkles say their agent did it, and pointing at them opens a small
 * card naming the agent, with the change's why when it has one. On a touch screen a tap does.
 *
 * Where no face is drawn (a history sentence, "written by", a reaction's tooltip) the sparkles alone carry it.
 * why: https://github.com/estiva-app/estiva-docs/blob/main/decisions/a-persons-agent-is-with-them-wherever-they-are-and-is-never-a-member-beside-them.md
 */
export interface AgentStarProps {
  agent: AgentOf
  className?: string
}

export function AgentStar({ agent, className }: AgentStarProps) {
  const mark = (
    <span className={cn('inline-flex items-center text-text-secondary', className)}>
      <IconSparkles size={13} stroke={1.75} aria-hidden />
      <span className="sr-only">
        , by {agent.name}
        {agent.why ? `: ${agent.why}` : ''}
      </span>
    </span>
  )
  // A preview card even with no why: a tooltip opens only on pointing, and on a phone a tap must name the agent too.
  return (
    <PreviewCard
      side="top"
      openOnTap
      // As wide as its words: a name alone in a 360px card reads as an empty box.
      className="w-auto"
      wrapperClassName="inline-flex"
      content={
        <div className="flex max-w-[280px] flex-col gap-1 p-3">
          <span className="text-body-2-strong text-text-primary">{agent.name}</span>
          {agent.why && <span className="text-body-2 text-text-secondary">{agent.why}</span>}
        </div>
      }
    >
      {mark}
    </PreviewCard>
  )
}

/** A person's name with the sparkles after it when their agent did this: what every row by a person's agent reads. */
export function NameWithAgent({ name, agent, className }: { name: string; agent?: AgentOf; className?: string }) {
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1', className)}>
      <span className="truncate">{name}</span>
      {agent && <AgentStar agent={agent} />}
    </span>
  )
}
