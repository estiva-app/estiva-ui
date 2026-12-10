// @vitest-environment jsdom
/**
 * A person's agent drawn as the person (WHA-3): their face with the lime sparkles disc, their name with the sparkles
 * after it, and pointing at either names the agent. A change with a why shows it in a card, on a tap too.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AgentStar, NameWithAgent } from './AgentStar'
import { Person } from './Person'

afterEach(cleanup)

const AGENT = { name: 'Agent (steered by Ana Duarte)' }

describe('the sparkles after a name', () => {
  it('follow the person’s name, and pointing at them names the agent', async () => {
    const user = userEvent.setup()
    const { container } = render(<NameWithAgent name="Ana Duarte" agent={AGENT} />)
    expect(container.textContent).toBe(`Ana Duarte, by ${AGENT.name}`)
    await user.hover(container.querySelector('svg')!.parentElement!)
    expect(await screen.findByText(AGENT.name)).toBeTruthy()
  })

  it('with no why, a tap on a touch screen names the agent', async () => {
    const user = userEvent.setup()
    render(<AgentStar agent={AGENT} />)
    await user.pointer({ keys: '[TouchA]', target: document.querySelector('svg')!.parentElement! })
    expect(await screen.findByText(AGENT.name)).toBeTruthy()
  })

  it('are not drawn after the person’s own name', () => {
    const { container } = render(<NameWithAgent name="Ana Duarte" />)
    expect(container.textContent).toBe('Ana Duarte')
    expect(container.querySelector('svg')).toBeNull()
  })

  it('with a why, a screen reader hears it after the agent', () => {
    const { container } = render(<AgentStar agent={{ ...AGENT, why: 'Asked to join; said yes.' }} />)
    expect(container.textContent).toBe(`, by ${AGENT.name}: Asked to join; said yes.`)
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
