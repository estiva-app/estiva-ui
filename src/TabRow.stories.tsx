import { useState, type ReactNode } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { IconSquareRounded } from '@tabler/icons-react'
import { fn } from 'storybook/test'
import { Button } from './Button'
import { ListTable, ListTableRow, type ListTableColumn } from './ListTable'
import { PageHeader } from './PageHeader'
import { Panel } from './Panel'
import { SearchInput } from './SearchInput'
import { TabRow } from './TabRow'
import { TeamChip } from './TeamChip'

const icon = <IconSquareRounded size={16} stroke={1.5} aria-hidden />
const columns: ListTableColumn[] = [
  { label: 'Group', width: 'large' },
  { label: 'Active', width: 'medium', keep: 'low' },
]
const names = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four']
const rows = names.map((name, i) => ({ id: String(i + 1), label: `Item ${name}`, group: i % 3 === 0 ? 'Group two' : 'Group one', active: i < 3 ? `${i + 2} hours ago` : `${i} days ago`, open: i % 4 !== 3 }))
type Tab = 'all' | 'open' | 'done'
const tabsFor = () => [
  { id: 'all' as const, label: 'All', count: rows.length },
  { id: 'open' as const, label: 'Open', count: rows.filter((row) => row.open).length },
  { id: 'done' as const, label: 'Done', count: rows.filter((row) => !row.open).length },
]

/** A page of items: its bar, the tab row, and the list under it, long enough to scroll under the tabs. */
function Page({ tab, onChange, end, header }: { tab: Tab; onChange: (tab: Tab) => void; end?: ReactNode; header?: ReactNode }) {
  const shown = rows.filter((row) => tab === 'all' || (tab === 'open') === row.open)
  return (
    <Panel
      title="Items"
      header={header ?? <PageHeader title="Items" />}
      above={<TabRow<Tab> aria-label="Items by status" tabs={tabsFor()} active={tab} onChange={onChange} {...(end ? { end } : {})} />}
      bodyClassName="flex flex-col gap-6 px-6 pb-5"
    >
      <ListTable aria-label="Items" columns={columns}>
        {shown.map((row) => (
          <ListTableRow key={row.id} href="#" label={row.label} icon={icon} cells={[row.group, row.active]} />
        ))}
      </ListTable>
    </Panel>
  )
}

/** The tab row of a page: its tabs at the left, what acts on the list at the right; it stays while the list scrolls. */
const meta = {
  title: 'Page structure/TabRow',
  component: TabRow,
  parameters: { layout: 'fullscreen' },
  args: { 'aria-label': 'Items by status', tabs: tabsFor(), active: 'all', onChange: fn() },
  argTypes: { tabs: { control: false }, end: { control: false } },
  decorators: [
    (Story) => (
      <div className="flex h-screen flex-col bg-bg-surface">
        <Story />
      </div>
    ),
  ],
  render: function Render(args) {
    const [tab, setTab] = useState<Tab>(args.active as Tab)
    return <Page tab={tab} onChange={(next) => (setTab(next), args.onChange(next))} end={args.end} />
  },
} satisfies Meta<typeof TabRow<Tab>>

export default meta
type Story = StoryObj<typeof meta>

/** Tabs alone: the row keeps a field's height, so the tabs sit where they sit on a page with a search. */
export const Default: Story = {}

/** A search at its end, in a box of its width. */
export const WithASearch: Story = {
  name: 'With a search',
  args: {
    end: (
      <div className="w-64">
        <SearchInput placeholder="Find an item" aria-label="Find an item" />
      </div>
    ),
  },
}

/** A button at its end, for what adds to the list. */
export const WithAButton: Story = {
  name: 'With a button',
  args: {
    end: (
      <Button variant="primary" size="small">
        Add item
      </Button>
    ),
  },
}

/** Under a page that lists one group's items: the title, and the group's chip after it. */
export const UnderOneGroupsPage: Story = {
  name: 'Under one group’s page',
  render: function Render(args) {
    const [tab, setTab] = useState<Tab>(args.active as Tab)
    return <Page tab={tab} onChange={(next) => (setTab(next), args.onChange(next))} header={<PageHeader title="Items" after={<TeamChip name="Group one" href="#" />} />} />
  },
}
