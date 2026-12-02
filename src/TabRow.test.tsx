// @vitest-environment jsdom
/**
 * What the page claims: the row names its tabs for assistive technology, a click on a tab chooses it, and what acts on
 * the list sits at the row's end. Where the row sits (20px under the bar, a field's height, the list 24px under it) is
 * measured in the browser, on the stories at 150%, not here: jsdom has no layout.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TabRow } from './TabRow'

afterEach(cleanup)

const tabs = [
  { id: 'all', label: 'All', count: 4 },
  { id: 'open', label: 'Open', count: 3 },
  { id: 'done', label: 'Done', count: 1 },
] as const

describe('TabRow', () => {
  it('names its tabs for assistive technology, and a click on a tab chooses it', async () => {
    const onChange = vi.fn()
    render(<TabRow aria-label="Items by status" tabs={[...tabs]} active="all" onChange={onChange} />)
    expect(screen.getByRole('tablist', { name: 'Items by status' })).toBeTruthy()
    await userEvent.click(screen.getByRole('tab', { name: /Open/ }))
    expect(onChange).toHaveBeenCalledWith('open')
  })

  it('draws what acts on the list at its end, beside the tabs', () => {
    render(<TabRow aria-label="Items by status" tabs={[...tabs]} active="all" onChange={() => {}} end={<button type="button">Add item</button>} />)
    expect(screen.getByRole('button', { name: 'Add item' })).toBeTruthy()
    expect(screen.getAllByRole('tab')).toHaveLength(3)
  })
})
