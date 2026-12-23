// @vitest-environment jsdom
/**
 * One file, one card, in every app (5ebf2756): what the card built from
 * interop's projection shows — its key, its most recently changed items and
 * how many of all of them are done, pickers for a reader who may change it,
 * words for an archived file and for one whose app shares no control.
 */
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LinkCard } from './LinkCard'
import { LinkChip } from './LinkChip'
import { linkStateFrom, type LinkedFromOptions, type LinkedSource } from './linkedFrom'
import { LinkRow } from './LinkRow'

afterEach(cleanup)

const OWNER = 'a'.repeat(64)
const OTHER = 'b'.repeat(64)
const PEOPLE = { [OWNER]: { displayName: 'Person one' }, [OTHER]: { displayName: 'Person two' } }

const STATUSES = [
  { value: 'todo', label: 'Todo', colour: 'neutral' },
  { value: 'doing', label: 'Doing', colour: 'blue' },
  { value: 'done', label: 'Done', colour: 'green' },
  { value: 'dropped', label: 'Dropped', colour: 'muted' },
]

function item(n: number, status: (typeof STATUSES)[number], changedAt: number): LinkedSource {
  return {
    ref: `2:${OWNER}:item-${n}`,
    address: `2:${OWNER}:item-${n}`,
    kind: 2,
    widget: 'row',
    slots: { title: { value: `Item ${n}`, field: 'title' }, status: { value: status.label, colour: status.colour, field: 'status' } },
    meta: [
      { value: `ABC-${n}`, field: 'ref' },
      { value: OWNER, field: 'assignee', isPubkey: true, label: 'Assignee' },
    ],
    people: PEOPLE,
    actions: [],
    changedAt,
  }
}

const [TODO, DOING, DONE, DROPPED] = STATUSES

/** Nine items: 3 done, 1 dropped. Items 8 and 9 changed in the same second. */
const ITEMS = [
  item(1, DONE, 100),
  item(2, DONE, 200),
  item(3, TODO, 900),
  item(4, DOING, 400),
  item(5, DROPPED, 500),
  item(6, TODO, 600),
  item(7, DONE, 50),
  item(9, TODO, 800),
  item(8, DOING, 800),
]

const GROUP: LinkedSource = {
  ref: `1:${OWNER}:group`,
  address: `1:${OWNER}:group`,
  kind: 1,
  widget: 'card',
  slots: {
    title: { value: 'Group one', field: 'title' },
    subtitle: { value: 'What the group is for.' },
    status: { value: 'Doing', colour: 'blue', field: 'status' },
  },
  meta: [
    { value: 'ABC', field: 'key' },
    { value: OWNER, field: 'lead', isPubkey: true, label: 'Lead' },
  ],
  children: ITEMS,
  people: PEOPLE,
  actions: [
    { id: 'set-status', label: 'Status', control: 'select', field: 'status', current: 'doing', options: STATUSES },
    { id: 'set-lead', label: 'Lead', control: 'pubkey', field: 'lead', current: OWNER },
  ],
}

const options = (more: Partial<LinkedFromOptions> = {}): LinkedFromOptions => ({
  hrefOf: (object, top) => `#${top ? 'top' : 'row'}-${object.address}`,
  previewText: (body) => body.replace(/\*/g, ''),
  directory: PEOPLE,
  ...more,
})

const UNREAD = { kind: 'file' as const, noun: 'File' }

const rowTitles = () =>
  screen
    .getAllByRole('link')
    .map((link) => link.textContent ?? '')
    .filter((text) => /^ABC-\d/.test(text) || /^Item \d/.test(text))

describe('a card built from interop’s projection', () => {
  it('lists the 7 most recently changed items, newest first, a tie going to the address', () => {
    render(<LinkCard link={linkStateFrom(GROUP, UNREAD, options())} />)
    const rows = rowTitles().map((text) => text.match(/Item \d/)?.[0])
    expect(rows).toEqual(['Item 3', 'Item 8', 'Item 9', 'Item 6', 'Item 5', 'Item 4', 'Item 2'])
  })

  it('keeps the order it was given when nothing says when an item changed', () => {
    const unknown = ITEMS.map(({ changedAt: _, ...rest }) => rest)
    render(<LinkCard link={linkStateFrom({ ...GROUP, children: unknown }, UNREAD, options())} />)
    const rows = rowTitles().map((text) => text.match(/Item \d/)?.[0])
    expect(rows).toEqual(['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Item 5', 'Item 6', 'Item 7'])
  })

  it('counts every item in its ring, listed or not, a dropped one in the total and not as done, from an interop that does not count', () => {
    render(<LinkCard link={linkStateFrom(GROUP, UNREAD, options())} />)
    expect(screen.getByText('3/9')).toBeTruthy()
  })

  it('draws the progress interop counts, the one every app draws: a dropped item out of both numbers', () => {
    render(<LinkCard link={linkStateFrom({ ...GROUP, progress: { done: 3, total: 8 } }, UNREAD, options())} />)
    expect(screen.getByText('3/8')).toBeTruthy()
  })

  it('shows a status no listing names as the current value, by its id, greyed and not pickable, above the rest', async () => {
    const user = userEvent.setup()
    const onAct = vi.fn()
    const blocked = { ...GROUP, actions: [{ ...GROUP.actions[0], current: 'blocked' }, GROUP.actions[1]] }
    render(<LinkCard link={linkStateFrom(blocked, UNREAD, options({ onAct }))} />)
    const status = screen.getByRole('combobox', { name: 'Status' })
    expect(status.textContent).toContain('blocked')
    await user.click(status)
    const listed = await screen.findAllByRole('option')
    // The first is the current value, so it carries the chosen row's ✓.
    expect(listed[0].textContent).toMatch(/^blocked/)
    expect(listed.slice(1).map((option) => option.textContent)).toEqual(['Todo', 'Doing', 'Done', 'Dropped'])
    expect(listed[0].getAttribute('aria-disabled')).toBe('true')
    await user.click(listed[0])
    expect(onAct).not.toHaveBeenCalled()
    await user.click(screen.getByRole('option', { name: /Doing/ }))
    expect(onAct).toHaveBeenCalledWith('set-status', 'doing')
  })

  it('shows its key before its title, in the card and in the chip', () => {
    render(<LinkCard link={linkStateFrom(GROUP, UNREAD, options())} />)
    expect(screen.getByText('ABC')).toBeTruthy()
    cleanup()
    render(<LinkChip link={linkStateFrom(GROUP, UNREAD, options())} />)
    expect(screen.getByText('ABC')).toBeTruthy()
  })

  it('lets a reader who may change it pick a status and a lead, through the app’s own actions', async () => {
    const user = userEvent.setup()
    const onAct = vi.fn()
    render(<LinkCard link={linkStateFrom(GROUP, UNREAD, options({ onAct }))} />)
    await user.click(screen.getByRole('combobox', { name: 'Status' }))
    await user.click(await screen.findByRole('option', { name: /Done/ }))
    expect(onAct).toHaveBeenCalledWith('set-status', 'done')
    await user.click(screen.getByRole('combobox', { name: 'Lead' }))
    await user.click(await screen.findByRole('option', { name: /Person two/ }))
    expect(onAct).toHaveBeenCalledWith('set-lead', OTHER)
  })

  it('draws an agent picked as the lead as the robot, in the picker and its list', async () => {
    const user = userEvent.setup()
    const agent = { ...PEOPLE, [OWNER]: { displayName: 'Claude (steered by Person two)', bot: true } }
    render(<LinkCard link={linkStateFrom({ ...GROUP, people: agent }, UNREAD, options({ onAct: vi.fn(), directory: agent }))} />)
    const robot = 'svg path[d^="M13.5 2C13.5 2.44425"]'
    const lead = screen.getByRole('combobox', { name: 'Lead' })
    expect(lead.querySelectorAll(robot).length).toBe(1)
    await user.click(lead)
    expect((await screen.findByRole('option', { name: /Claude/ })).querySelectorAll(robot).length).toBe(1)
  })

  it('shows an archived file’s status and lead as words, even to a reader who could change them', () => {
    render(<LinkCard link={linkStateFrom({ ...GROUP, archived: { by: OWNER, at: 1 } }, UNREAD, options({ onAct: vi.fn() }))} />)
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.getAllByText('Doing').length).toBeGreaterThan(0)
  })

  it('names the owner as words when the file’s app shares no control for it', () => {
    const card = render(<LinkCard link={linkStateFrom({ ...GROUP, children: [], actions: [] }, UNREAD, options({ onAct: vi.fn() }))} />)
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(within(card.container).getByText('Person one')).toBeTruthy()
  })

  it('opens the file and each row where the app says', () => {
    render(<LinkCard link={linkStateFrom(GROUP, UNREAD, options())} />)
    expect(screen.getByRole('link', { name: /Group one/ }).getAttribute('href')).toBe(`#top-${GROUP.address}`)
    expect(screen.getByRole('link', { name: /Item 3/ }).getAttribute('href')).toBe(`#row-2:${OWNER}:item-3`)
  })
})

// Katerina, 30 Oct: "there are no metadata in the card, no date no person".
describe('an Artifact’s link', () => {
  const ARTIFACT: LinkedSource = {
    ref: `30852:${OTHER}:review`,
    address: `30852:${OTHER}:review`,
    kind: 30852,
    namedType: 'osnova.artifact',
    noun: 'artifact',
    widget: 'card',
    slots: { title: { value: 'UX review', field: 'title' } },
    meta: [],
    actions: [],
  }
  const spark = (container: HTMLElement) => container.querySelector('svg.tabler-icon-file-spark') !== null

  it('draws the Artifact icon and says Artifact, as a chip, a row and a card', () => {
    const link = linkStateFrom(ARTIFACT, UNREAD, options())
    for (const view of [<LinkChip link={link} />, <LinkRow link={link} />, <LinkCard link={link} />]) {
      const { container } = render(view)
      expect(spark(container)).toBe(true)
      cleanup()
    }
    const card = render(<LinkCard link={link} />)
    expect(within(card.container).getByText(/Artifact/)).toBeTruthy()
  })

  it('keeps a signal, a named file of another type, on the file icon', () => {
    const { container } = render(<LinkRow link={linkStateFrom({ ...ARTIFACT, namedType: 'osnova.highlight', noun: 'decision' }, UNREAD, options())} />)
    expect(spark(container)).toBe(false)
  })
})

describe('a team’s topic', () => {
  const topic = (d: string): LinkedSource => ({
    ref: `30840:${OWNER}:${d}`, address: `30840:${OWNER}:${d}`, kind: 30840, noun: 'initiative', widget: 'row', slots: { title: { value: d } }, meta: [], actions: [],
  })
  const options: LinkedFromOptions = { hrefOf: () => '/x', previewText: (body) => body, isSpace: (address) => address.endsWith(':Bugs') }
  const stateOf = (d: string) => linkStateFrom(topic(d), { kind: 'topic', noun: 'Initiative' }, options)

  it('draws # in a chip, a row and a card, and is called a topic; an initiative keeps ◎ and its word', () => {
    for (const draw of [(d: string) => <LinkChip link={stateOf(d)} />, (d: string) => <LinkRow link={stateOf(d)} />, (d: string) => <LinkCard link={stateOf(d)} />]) {
      const space = render(draw('Bugs'))
      expect(space.container.querySelector('.tabler-icon-hash')).not.toBeNull()
      expect(space.container.querySelector('.tabler-icon-target')).toBeNull()
      expect(space.container.textContent).not.toContain('Initiative')
      cleanup()
      const initiative = render(draw('Launch'))
      expect(initiative.container.querySelector('.tabler-icon-target')).not.toBeNull()
      expect(initiative.container.querySelector('.tabler-icon-hash')).toBeNull()
      cleanup()
    }
    render(<LinkCard link={stateOf('Bugs')} />)
    expect(screen.getByText('Topic')).toBeTruthy()
  })

  it('is called a topic where the reader cannot open it, even when its app names no type', () => {
    const { noun: _, ...unnamed } = topic('Bugs')
    render(<LinkRow link={linkStateFrom({ ...unnamed, appName: 'Peek', unreachable: true }, { kind: 'topic', noun: 'Initiative' }, options)} />)
    expect(screen.getByText('You can\'t open this topic')).toBeTruthy()
  })

  it('is called a topic among the files a team’s card lists, beside an initiative', () => {
    const team: LinkedSource = { ref: '39000:team', address: `39000:${OWNER}:team`, kind: 39000, noun: 'team', widget: 'card', slots: { title: { value: 'Product' } }, meta: [], actions: [], children: [topic('Bugs'), topic('Launch')] }
    render(<LinkCard link={linkStateFrom(team, { kind: 'topic', noun: 'Team' }, options)} />)
    expect(screen.getAllByText(/^(Topic|Initiative)$/).map((word) => word.textContent)).toEqual(['Topic', 'Initiative'])
  })
})

describe('when it changed, and who made it', () => {
  const now = Math.floor(Date.now() / 1000)
  const PAGE: LinkedSource = {
    ref: `30842:${OTHER}:page`,
    address: `30842:${OTHER}:page`,
    kind: 30842,
    widget: 'card',
    slots: { title: { value: 'Page one', field: 'title' }, subtitle: { value: 'What the page is for.' } },
    meta: [],
    actions: [],
    changedAt: now - 2 * 3600,
  }

  it('says when it last changed, and who made it, by the key its address is signed by', () => {
    const card = render(<LinkCard link={linkStateFrom(PAGE, UNREAD, options())} />)
    expect(within(card.container).getByText('Updated 2h ago')).toBeTruthy()
    expect(within(card.container).getByText('PT')).toBeTruthy()
  })

  it('says it in the app’s words when the app gives them', () => {
    render(<LinkCard link={linkStateFrom(PAGE, UNREAD, options({ whenOf: () => 'Tuesday' }))} />)
    expect(screen.getByText('Updated Tuesday')).toBeTruthy()
  })

  it('names nobody it cannot name, and a topic, whose key is its relay’s', () => {
    const stranger = { ...PAGE, address: `30842:${'c'.repeat(64)}:page` }
    render(<LinkCard link={linkStateFrom(stranger, UNREAD, options())} />)
    expect(screen.getByText('Updated 2h ago')).toBeTruthy()
    cleanup()
    render(<LinkCard link={linkStateFrom({ ...PAGE, kind: 39000, address: `39000:${OTHER}:topic` }, UNREAD, options())} />)
    expect(screen.getByText('Updated 2h ago')).toBeTruthy()
  })

  it('draws an agent who made it as the robot, from its profile (Katerina, 1 November)', () => {
    const card = render(<LinkCard link={linkStateFrom(PAGE, UNREAD, options({ directory: { ...PEOPLE, [OTHER]: { displayName: 'Claude (steered by Person one)', bot: true } } }))} />)
    // A person named so would be "C"; the agent is the robot instead.
    expect(within(card.container).queryByText('C')).toBeNull()
    expect(card.container.querySelectorAll('svg path[d^="M13.5 2C13.5 2.44425"]').length).toBe(1)
  })

  it('leaves the person to the owner picker on a file that has one', () => {
    const card = render(<LinkCard link={linkStateFrom({ ...GROUP, children: [] }, UNREAD, options())} />)
    expect(within(card.container).queryByText('PT')).toBeNull()
  })

  it('counts minutes, hours and days, then gives the date', () => {
    const at = (gone: number) => {
      cleanup()
      render(<LinkCard link={linkStateFrom({ ...PAGE, address: undefined, changedAt: now - gone }, UNREAD, options())} />)
      return screen.getByText(/^Updated /).textContent
    }
    expect(at(10)).toBe('Updated just now')
    expect(at(5 * 60)).toBe('Updated 5m ago')
    expect(at(3 * 86400)).toBe('Updated 3d ago')
    expect(at(30 * 86400)).not.toMatch(/ago/)
  })
})

describe('a file the reader cannot read', () => {
  it('says you cannot open it, with nowhere to go, even where its app names an address', () => {
    const stub: LinkedSource = { ...GROUP, unreachable: true, noun: 'group', appName: 'App one', openUrl: 'https://app.example/x' }
    render(<LinkCard link={linkStateFrom(stub, UNREAD, options())} />)
    expect(screen.getByText("You can't open this group")).toBeTruthy()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('is named by its app when its type has no name, as the record a-file-is-labelled-by-its-type-not-its-app says', () => {
    render(<LinkCard link={linkStateFrom({ ...GROUP, unreachable: true, appName: 'App one' }, { kind: 'file', noun: 'Record' }, options())} />)
    expect(screen.getByText("You can't open this file in App one")).toBeTruthy()
  })

  // Miky, 3 November: nobody opens "a Peek"; the app is where the file lives.
  it('says an app-named file is a file in that app, its name as written: "this file in Peek", never "this Peek"', () => {
    render(<LinkCard link={linkStateFrom({ ...GROUP, unreachable: true, appName: 'Peek' }, { kind: 'file', noun: 'Record' }, options())} />)
    expect(screen.getByText("You can't open this file in Peek")).toBeTruthy()
  })

  it('says a read that failed could not load, from the same lookup, never that you cannot open it', () => {
    render(<LinkCard link={linkStateFrom(null, { kind: 'file', noun: 'Record', failed: true }, options())} />)
    expect(screen.getByText("Couldn't load this record")).toBeTruthy()
    expect(screen.queryByText(/can't open/)).toBeNull()
  })

  it('says a deleted app-named file is a file in that app, never "Peek deleted"', () => {
    render(<LinkCard link={{ state: 'unavailable', kind: 'file', noun: 'Peek', named: true, deleted: true }} />)
    expect(screen.getByText('File in Peek deleted')).toBeTruthy()
  })

  it('reads as the address says while it loads and when nothing came back', () => {
    render(<LinkCard link={linkStateFrom(null, { kind: 'file', noun: 'Record' }, options())} />)
    expect(screen.getByText("You can't open this record")).toBeTruthy()
  })

  it('says it was deleted when a trusted deletion names it, and offers no way out', () => {
    render(<LinkCard link={linkStateFrom(null, { kind: 'file', noun: 'Record', deleted: true }, options())} />)
    expect(screen.getByText('Record deleted')).toBeTruthy()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('stays the URL it was written as, deleted or not available, in a chip, a row and a card alike', () => {
    const url = 'https://app.example/item/one'
    for (const unread of [{ kind: 'file' as const, noun: 'Record', url }, { kind: 'file' as const, noun: 'Record', url, deleted: true }]) {
      for (const Widget of [LinkChip, LinkRow, LinkCard]) {
        render(<Widget link={linkStateFrom(null, unread, options())} />)
        expect(screen.getByRole('link', { name: url }).getAttribute('href')).toBe(url)
        expect(screen.queryByText(/not available|deleted/)).toBeNull()
        cleanup()
      }
    }
    render(<LinkRow link={linkStateFrom({ ...GROUP, unreachable: true, appName: 'App one' }, { kind: 'file', noun: 'Record', url }, options())} />)
    expect(screen.getByRole('link', { name: url })).toBeTruthy()
  })
})

describe('what it is called, and whether it is archived', () => {
  it('is called by its app when its type has no name, and by its type when it has one', () => {
    const { rerender } = render(<LinkRow link={linkStateFrom({ ...GROUP, appName: 'App one' }, UNREAD, options())} preview={false} />)
    expect(screen.getByText(/^ABC · App one/)).toBeTruthy()
    rerender(<LinkRow link={linkStateFrom({ ...GROUP, noun: 'group', appName: 'App one' }, UNREAD, options())} preview={false} />)
    expect(screen.getByText(/^ABC · Group/)).toBeTruthy()
  })

  it('says "Archived" on its row and its card, its values words', () => {
    const archived = { ...GROUP, noun: 'group', archived: true }
    render(<LinkRow link={linkStateFrom(archived, UNREAD, options())} preview={false} />)
    expect(screen.getByText(/^ABC · Group · Archived/)).toBeTruthy()
    cleanup()
    render(<LinkCard link={linkStateFrom(archived, UNREAD, options({ onAct: () => {} }))} />)
    expect(screen.getByText(/^ABC · Group · Archived/)).toBeTruthy()
    expect(screen.queryByRole('combobox')).toBeNull()
  })
})

describe('a message', () => {
  it('is drawn as its author’s words, through the app’s preview', () => {
    const message: LinkedSource = {
      ref: 'e'.repeat(64),
      eventId: 'e'.repeat(64),
      kind: 9,
      widget: ['message', 'card'],
      slots: { title: { value: OTHER, isPubkey: true, field: 'pubkey' }, body: { value: 'Ship it **today**' } },
      meta: [],
      people: PEOPLE,
      actions: [],
    }
    render(<LinkCard link={linkStateFrom(message, UNREAD, options())} />)
    expect(screen.getByText('Person two')).toBeTruthy()
    expect(screen.getByText('Ship it today')).toBeTruthy()
  })
})
