// @vitest-environment jsdom
/**
 * What the page claims: the headings come from `columns` and the cells line up under them; a dash where a cell is not
 * read; the whole row is the link and its end stays its own control; a row's look has no edge.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Chip } from './Chip'
import { ListTable, ListTableRow } from './ListTable'

afterEach(cleanup)

const columns = [{ label: 'Team', width: 'large' as const }, { label: 'Active', keep: 'low' as const }]

describe('ListTable', () => {
  // "Everything is crammed together on the left … names/desc at the left and the rest on the right" (Katerina, 17 November).
  it('gives the name the room on the left and puts the facts together on the right, 24px apart', () => {
    render(
      <ListTable aria-label="Items" columns={columns}>
        <ListTableRow href="/one" label="Item one" cells={['Group one', undefined]} />
      </ListTable>,
    )
    const row = screen.getByText('Item one').closest('[role=row]') as HTMLElement
    const name = within(row).getAllByRole('cell')[0]!
    expect(name.className.split(' ')).toContain('flex-1')
    expect(name.className.split(' ')).not.toContain('max-w-sm')
    expect(row.className.split(' ')).toContain('gap-6')
    const heads = screen.getAllByRole('columnheader')[0]!.parentElement!
    expect(heads.className.split(' ')).toContain('gap-6')
    expect(screen.getAllByRole('columnheader')[0]!.className.split(' ')).not.toContain('max-w-sm')
  })

  it('heads its columns, and each row has one cell per heading, a dash where it is not read', () => {
    render(
      <ListTable aria-label="Items" columns={columns}>
        <ListTableRow href="/one" label="Item one" cells={['Group one', undefined]} />
      </ListTable>,
    )
    const table = screen.getByRole('table', { name: 'Items' })
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Name', 'Team', 'Active'])
    const row = screen.getByText('Item one').closest('[role=row]') as HTMLElement
    expect(within(row).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['Item one', 'Group one', '–'])
  })

  it('makes the whole row its link, and its end its own button', async () => {
    const join = vi.fn()
    render(
      <ListTable aria-label="Items" columns={columns} end>
        <ListTableRow href="/one" label="Item one" cells={['Group one', 'Today']} end={<button onClick={join}>Join</button>} data-item="one" />
      </ListTable>,
    )
    const link = screen.getByRole('link', { name: 'Item one' })
    expect(link.getAttribute('href')).toBe('/one')
    await userEvent.click(screen.getByRole('button', { name: 'Join' }))
    expect(join).toHaveBeenCalledOnce()
    const row = link.closest('[role=row]') as HTMLElement
    expect(row.getAttribute('data-item')).toBe('one')
    expect(row.className).toContain('rounded-lg')
    expect(row.className).not.toMatch(/\bborder\b/)
  })

  it('draws no headings when it has no columns, only the rows', () => {
    render(
      <ListTable aria-label="Items" columns={[]}>
        <ListTableRow href="/one" label="Item one" cells={[]} />
      </ListTable>,
    )
    expect(screen.queryAllByRole('columnheader')).toHaveLength(0)
    expect(screen.getByRole('link', { name: 'Item one' })).toBeTruthy()
  })

  it('hides its headings on screen with headings={false}, and still names every cell to assistive technology', () => {
    render(
      <ListTable aria-label="Items" columns={columns} headings={false}>
        <ListTableRow href="/one" label="Item one" cells={['Group one', 'Today']} />
      </ListTable>,
    )
    const headers = screen.getAllByRole('columnheader')
    expect(headers.map((cell) => cell.textContent)).toEqual(['Name', 'Team', 'Active'])
    expect(headers[0]!.closest('[role=row]')!.className).toMatch(/\bsr-only\b/)
    const row = screen.getByText('Item one').closest('[role=row]') as HTMLElement
    expect(within(row).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['Item one', 'Group one', 'Today'])
  })

  it('shows its headings by default', () => {
    render(
      <ListTable aria-label="Items" columns={columns}>
        <ListTableRow href="/one" label="Item one" cells={['Group one', 'Today']} />
      </ListTable>,
    )
    expect(screen.getAllByRole('columnheader')[0]!.closest('[role=row]')!.className).not.toMatch(/\bsr-only\b/)
  })

  // A Leaf document listed in Ship opens in Leaf, beside Ship (Katerina, 23 November).
  it('opens another app’s row in a new tab, as the kit’s Link external does', () => {
    render(
      <ListTable aria-label="Items" columns={columns}>
        <ListTableRow href="https://leaf.example/doc" label="A document" cells={['Group one', 'Today']} external />
        <ListTableRow href="/one" label="Item one" cells={['Group one', 'Today']} />
      </ListTable>,
    )
    const outside = screen.getByRole('link', { name: 'A document' })
    expect(outside.getAttribute('target')).toBe('_blank')
    expect(outside.getAttribute('rel')).toBe('noopener noreferrer')
    expect(screen.getByRole('link', { name: 'Item one' }).getAttribute('target')).toBeNull()
  })

  // A document's pages under it, as Ship's initiative page folds them (Katerina, 23 November).
  it('holds rows under a row, shut until its arrow opens them, in the same columns', async () => {
    render(
      <ListTable aria-label="Items" columns={columns}>
        <ListTableRow href="/doc" label="A document" cells={['Group one', 'Today']}>
          <ListTableRow href="/page" label="A page" cells={['Group one', 'Yesterday']} />
        </ListTableRow>
      </ListTable>,
    )
    // Shut: the page is not offered, and the arrow says so.
    expect(screen.queryByRole('link', { name: 'A page' })).toBeNull()
    const arrow = screen.getByRole('button', { name: 'Show what is under A document' })
    expect(arrow.getAttribute('aria-expanded')).toBe('false')
    // The row itself still opens its own thing.
    expect(screen.getByRole('link', { name: 'A document' }).getAttribute('href')).toBe('/doc')
    await userEvent.click(arrow)
    const page = screen.getByRole('link', { name: 'A page' })
    expect(screen.getByRole('button', { name: 'Hide what is under A document' }).getAttribute('aria-expanded')).toBe('true')
    // Its own row, with the list's columns: the name, then a cell per column.
    const pageRow = page.closest('[role=row]') as HTMLElement
    expect(within(pageRow).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['A page', 'Group one', 'Yesterday'])
  })

  it('lets the caller own whether a row’s rows are open', async () => {
    const onOpenChange = vi.fn()
    render(
      <ListTable aria-label="Items" columns={columns}>
        <ListTableRow href="/doc" label="A document" cells={['Group one', 'Today']} open onOpenChange={onOpenChange}>
          <ListTableRow href="/page" label="A page" cells={['Group one', 'Yesterday']} />
        </ListTableRow>
      </ListTable>,
    )
    expect(screen.getByRole('link', { name: 'A page' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Hide what is under A document' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  // Ship's lists of several kinds keep one set of columns: a fact a kind does not have is nothing, one not read is a dash.
  it('draws nothing for an empty cell and a dash for one not read yet', () => {
    render(
      <ListTable aria-label="Items" columns={columns}>
        <ListTableRow href="/one" label="Item one" cells={['', undefined]} />
      </ListTable>,
    )
    const row = screen.getByText('Item one').closest('[role=row]') as HTMLElement
    expect(within(row).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['Item one', '', '–'])
  })

  // Ship's old document row: "Nowhere to open it: no link that would look like a link".
  it('draws a row with nowhere to open as words, not a link', () => {
    render(
      <ListTable aria-label="Items" columns={columns}>
        <ListTableRow label="A file with no address" cells={['Group one', 'Today']} />
      </ListTable>,
    )
    expect(screen.getByText('A file with no address')).toBeTruthy()
    expect(screen.queryByRole('link')).toBeNull()
    const row = screen.getByText('A file with no address').closest('[role=row]') as HTMLElement
    // No anchor at all, and no fill under the pointer: nothing on it looks like something to press.
    expect(row.querySelector('a')).toBeNull()
    expect(row.className.split(' ')).not.toContain('hover:bg-bg-hover')
    expect(within(row).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['A file with no address', 'Group one', 'Today'])
  })

  it('puts a chip right after the name, on its line, opening its own page and not the row’s', async () => {
    const openRow = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    const openChip = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    render(
      <ListTable aria-label="Items" columns={columns}>
        <ListTableRow href="/one" label="Item one" description="A line" onClick={openRow} after={<Chip label="Group one" href="/group" onClick={openChip} />} cells={['', '']} />
      </ListTable>,
    )
    const chip = screen.getByRole('link', { name: 'Group one' })
    expect(chip.getAttribute('href')).toBe('/group')
    // The row's link names the row alone; the chip is a second link beside it.
    expect(screen.getByRole('link', { name: 'Item one' }).getAttribute('href')).toBe('/one')
    // On the name's line: the name and the chip share a line, the description is under them.
    expect(chip.closest('span')?.parentElement?.textContent).toBe('Item oneGroup one')
    await userEvent.click(chip)
    expect(openChip).toHaveBeenCalledTimes(1)
    expect(openRow).not.toHaveBeenCalled()
  })

  it('refuses a row outside a list', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<ListTableRow href="/one" label="Item one" cells={[]} />)).toThrow(/inside one/)
  })
})
