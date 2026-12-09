import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import { ActivityLine } from './ActivityLine'
import { AgentStar, NameWithAgent } from './AgentStar'
import { Avatar, type AgentLook } from './Avatar'
import { AvatarGroup } from './AvatarGroup'
import { ConversationCard } from './ConversationCard'
import { Person } from './Person'
import { TooltipProvider } from './Tooltip'

/**
 * Prototype — concept/agent-as-its-person (9 Dec). What a person's agent did is drawn as the person: their face with a
 * mark on its corner, their name with a ✦ after it. Pointing at either names the agent.
 */
const meta = {
  title: 'People/Agent mark',
  component: AgentStar,
  args: { agent: { name: 'Claude (steered by Ana Duarte)' } },
  parameters: { controls: { disable: true }, a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  decorators: [(Story) => <TooltipProvider><Story /></TooltipProvider>],
} satisfies Meta<typeof AgentStar>

export default meta
type Story = StoryObj<typeof meta>

/** A portrait, inline, so the story needs nothing from anywhere. */
const ANA =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="%237ea8ff"/><circle cx="20" cy="16" r="7" fill="%23f3d6c0"/><path d="M6 40c2-9 8-13 14-13s12 4 14 13z" fill="%23394867"/><path d="M12 15c0-6 4-9 8-9s8 3 8 9c-2-3-5-4-8-4s-6 1-8 4z" fill="%233b2a20"/></svg>'
const ANAS_CLAUDE = { name: 'Claude (steered by Ana Duarte)' }
const ANAS_CODEX = { name: 'Codex (steered by Ana Duarte)' }
const BENS_CLAUDE = { name: 'Claude (steered by Ben Carter)' }
const SIZES = [16, 18, 20, 22, 24, 28, 32, 36]
const LOOKS: { look: AgentLook; label: string }[] = [
  { look: 'robot', label: 'A · robot disc' },
  { look: 'sparkle', label: 'B · sparkles disc (chosen, drawn in the apps)' },
  { look: 'ring', label: 'C · lime ring' },
]

const Caption = ({ children }: { children: ReactNode }) => <span className="text-caption text-text-muted">{children}</span>

/** Every face size the apps use, in each of three marks, beside the same face with no mark. Point at a face: it names the agent. */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {LOOKS.map(({ look, label }) => (
        <div key={look} className="flex flex-col gap-2">
          <Caption>{label}</Caption>
          <div className="flex items-end gap-5">
            {SIZES.map((size) => (
              <div key={size} className="flex flex-col items-center gap-2">
                <Avatar size={size} name="Ana Duarte" src={ANA} agent={ANAS_CLAUDE} agentLook={look} />
                <Avatar size={size} name="Ana Duarte" agent={ANAS_CLAUDE} agentLook={look} />
                <Caption>{size}</Caption>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <Caption>Today: the person, and their agent as a robot</Caption>
        <div className="flex items-end gap-5">
          {SIZES.map((size) => (
            <div key={size} className="flex flex-col items-center gap-2">
              <Avatar size={size} name="Ana Duarte" src={ANA} />
              <Avatar size={size} name="Claude (steered by Ana Duarte)" bot />
              <Caption>{size}</Caption>
            </div>
          ))}
        </div>
      </div>
    </div>
  ),
}

/** The ✦ after a name: the text star, or the kit's sparkles (⌘K's question icon). Point at it: it names the agent. */
export const Names: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(['star', 'sparkles'] as const).map((glyph) => (
        <div key={glyph} className="flex flex-col gap-2">
          <Caption>{glyph === 'star' ? 'Text star ✦' : 'Kit sparkles icon (chosen, drawn in the apps)'}</Caption>
          <div className="flex items-center gap-6">
            <span className="text-body-2-strong text-text-primary"><NameWithAgent name="Ana Duarte" agent={ANAS_CLAUDE} glyph={glyph} /></span>
            <span className="text-body-2 text-text-secondary"><NameWithAgent name="Ana Duarte" agent={ANAS_CLAUDE} glyph={glyph} /></span>
            <span className="text-caption text-text-secondary"><NameWithAgent name="Ana Duarte" agent={ANAS_CLAUDE} glyph={glyph} /></span>
          </div>
        </div>
      ))}
    </div>
  ),
}

/**
 * The states. Your own row has no mark. A colleague's agent is drawn the same way as yours. A person with two agents
 * gets the same mark for both; pointing says which. An agent that works for nobody keeps the robot. Until the person's
 * profile has loaded, the agent's own name shows, with the mark, never a blank face. A change with a why shows it on
 * pointing (or tapping, on a phone).
 */
export const States: Story = {
  render: () => {
    const row = (label: string, node: ReactNode) => (
      <div className="grid grid-cols-[220px_1fr] items-center gap-4">
        <Caption>{label}</Caption>
        <span className="text-body-2 text-text-primary">{node}</span>
      </div>
    )
    return (
      <div className="flex flex-col gap-3">
        {row('Ana herself', <Person size={20} name="Ana Duarte" picture={ANA} />)}
        {row("Ana's Claude", <Person size={20} name="Ana Duarte" picture={ANA} agent={ANAS_CLAUDE} />)}
        {row("Ana's second agent (point at it)", <Person size={20} name="Ana Duarte" picture={ANA} agent={ANAS_CODEX} />)}
        {row("A colleague's Claude", <Person size={20} name="Ben Carter" agent={BENS_CLAUDE} />)}
        {row('An agent that works for nobody', <Person size={20} name="Relay" bot />)}
        {row("Ana's profile not loaded yet", <Person size={20} name="Claude (steered by Ana Duarte)" agent={ANAS_CLAUDE} />)}
        {row('A change with its why (point or tap the ✦)', (
          <span className="inline-flex items-center gap-1 text-body-2 text-text-secondary">
            <span className="text-text-primary">Ana Duarte</span>
            <AgentStar agent={{ ...ANAS_CLAUDE, why: 'Ben asked to join; Ana said yes.' }} />
            <span>added Ben Carter to Item one</span>
          </span>
        ))}
      </div>
    )
  },
}

/** The kit's own parts, unchanged except for `agent`: a comment, its replies' faces, an activity line, a stack. */
export const InTheKitsParts: Story = {
  render: () => (
    <div className="flex max-w-[560px] flex-col gap-4">
      <ConversationCard
        author={{ name: 'Ana Duarte', picture: ANA, agent: ANAS_CLAUDE }}
        time="11:08 AM"
        replies={{ count: 3, faces: [{ name: 'Ben Carter' }, { name: 'Ana Duarte', picture: ANA, agent: ANAS_CLAUDE }, { name: 'Ana Duarte', picture: ANA }], last: '11:40 AM' }}
      >
        Moved the three open questions into one list and handed them to Ben.
      </ConversationCard>
      <ActivityLine person={{ name: 'Ana Duarte', picture: ANA, agent: ANAS_CLAUDE }} did="renamed Item one" time="2m" />
      <AvatarGroup size={18} members={[{ name: 'Ben Carter' }, { name: 'Ana Duarte', picture: ANA, agent: ANAS_CLAUDE }, { name: 'Ana Duarte', picture: ANA }]} />
    </div>
  ),
}
