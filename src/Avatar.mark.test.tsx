// @vitest-environment jsdom
/**
 * A face by a person's agent (WHA-3): the person's face with the lime sparkles disc on its corner, and pointing at it
 * names the agent. The sparkles after a name are in AgentStar.test.tsx.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Avatar } from './Avatar'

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
