// @vitest-environment jsdom
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Panel } from './Panel'

afterEach(cleanup)

function Breaks(): never {
  throw new Error('the body broke')
}

describe('Panel', () => {
  it('draws its own bar from its title', () => {
    render(<Panel title="Details">Body</Panel>)
    expect(screen.getByText('Details')).toBeTruthy()
  })

  it('draws a page’s own bar in place of its own, with `header`', () => {
    render(
      <Panel title="Details" header={<div>The page’s bar</div>}>
        Body
      </Panel>,
    )
    expect(screen.getByText('The page’s bar')).toBeTruthy()
    expect(screen.queryByText('Details')).toBeNull()
    expect(screen.getByText('Body')).toBeTruthy()
  })

  it('draws the row `above` gives between the bar and the body, outside the part that scrolls, so it stays', () => {
    const body = createRef<HTMLDivElement>()
    render(
      <Panel title="Details" above={<div>The tab row</div>} bodyRef={body}>
        Body
      </Panel>,
    )
    expect(screen.getByText('The tab row')).toBeTruthy()
    expect(body.current?.contains(screen.getByText('Body'))).toBe(true)
    expect(body.current?.contains(screen.getByText('The tab row'))).toBe(false)
  })

  it('keeps its title when it breaks, and drops the row above, which may be what broke', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <Panel title="Details" above={<div>The tab row</div>}>
        <Breaks />
      </Panel>,
    )
    expect(screen.getByText('Details')).toBeTruthy()
    expect(screen.queryByText('The tab row')).toBeNull()
    vi.restoreAllMocks()
  })

  it('keeps its title when it breaks, even with a page’s bar, which may be what broke', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <Panel title="Details" header={<div>The page’s bar</div>}>
        <Breaks />
      </Panel>,
    )
    expect(screen.getByText('Details')).toBeTruthy()
    expect(screen.queryByText('The page’s bar')).toBeNull()
    vi.restoreAllMocks()
  })
})
