// @vitest-environment jsdom
/**
 * The comment a thread answers, pinned at its top: written by a person's agent, it reads as the person with the agent
 * mark and the sparkles, as the comment itself does (WHA-4), so the thread never shows the agent's words as the
 * person's own.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { PinnedComment } from './PinnedComment'

afterEach(() => cleanup())

describe('a pinned comment', () => {
  it("by a person's agent names the person and their agent", () => {
    const { container } = render(<PinnedComment author={{ name: 'Ana Duarte', agent: { name: 'Claude (steered by Ana Duarte)' } }} time="9:14 AM" words="Here is the summary." />)
    expect(screen.getByText('Ana Duarte')).toBeTruthy()
    expect(container.textContent).toContain(', by Claude (steered by Ana Duarte)')
  })

  it('by the person names no agent', () => {
    const { container } = render(<PinnedComment author={{ name: 'Ana Duarte' }} time="9:14 AM" words="Can you summarise?" />)
    expect(container.textContent).not.toContain('by Claude')
  })
})
