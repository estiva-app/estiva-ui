// @vitest-environment jsdom
/**
 * A person's agent drawn as the person (WHA-3): their face with the lime sparkles disc, their name with the sparkles
 * after it, and pointing at either names the agent. A change with a why shows it in a card, on a tap too.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AgentStar, NameWithAgent } from './AgentStar'
import { Avatar } from './Avatar'
import { Person } from './Person'

afterEach(cleanup)

const AGENT = { name: 'Agent (steered by Ana Duarte)' }

describe('a face by a person’s agent', () => {
  it('is the person’s face, and pointing at it names the agent', async () => {
    const user = userEvent.setup()
    const { container } = render(<Avatar name="Ana Duarte" agent={AGENT} />)
    expect(container.textContent).toBe('AD')
    await user.hover(container.firstElementChild as HTMLElement)
    expect((await screen.findByRole('tooltip')).textContent).toBe(AGENT.name)
  })

  it('carries the sparkles from 20px up, and a plain disc below', () => {
    const sparkles = (size: number) => render(<Avatar size={size} name="Ana Duarte" agent={AGENT} />).container.querySelectorAll('svg').length
    expect(sparkles(24)).toBe(1)
    cleanup()
    expect(sparkles(20)).toBe(1)
    cleanup()
    expect(sparkles(18)).toBe(0)
  })

  it('the person’s own face has no mark', () => {
    const { container } = render(<Avatar name="Ana Duarte" />)
    expect(container.textContent).toBe('AD')
    expect(container.querySelector('svg')).toBeNull()
  })

  it('says the agent to a screen reader where the face has a label', () => {
    render(<Avatar name="Ana Duarte" label="Ana Duarte" agent={AGENT} />)
    expect(screen.getByLabelText(`Ana Duarte, by ${AGENT.name}`)).toBeTruthy()
  })
})

describe('the sparkles after a name', () => {
  it('follow the person’s name, and pointing at them names the agent', async () => {
    const user = userEvent.setup()
    const { container } = render(<NameWithAgent name="Ana Duarte" agent={AGENT} />)
    expect(container.textContent).toBe(`Ana Duarte, by ${AGENT.name}`)
    await user.hover(container.querySelector('svg')!.parentElement!)
    expect((await screen.findByRole('tooltip')).textContent).toBe(AGENT.name)
  })

  it('are not drawn after the person’s own name', () => {
    const { container } = render(<NameWithAgent name="Ana Duarte" />)
    expect(container.textContent).toBe('Ana Duarte')
    expect(container.querySelector('svg')).toBeNull()
  })

  it('with a why, a tap opens a card with the agent and the why', async () => {
    const user = userEvent.setup()
    render(<AgentStar agent={{ ...AGENT, why: 'Asked to join; said yes.' }} />)
    const mark = document.querySelector('svg')!.parentElement!
    await user.pointer({ keys: '[TouchA]', target: mark })
    expect(await screen.findByText('Asked to join; said yes.')).toBeTruthy()
    expect(screen.getAllByText(AGENT.name).length).toBeGreaterThan(0)
  })

  it('in a Person, the face and the name are the person’s and the sparkles follow', async () => {
    const { container } = render(<Person name="Ana Duarte" agent={AGENT} />)
    expect(container.textContent).toBe(`ADAna Duarte, by ${AGENT.name}`)
    await waitFor(() => expect(container.querySelectorAll('svg').length).toBe(2))
  })
})
