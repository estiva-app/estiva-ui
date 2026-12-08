import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { IconGripVertical, IconSquareRounded } from '@tabler/icons-react'
import { Card } from './Card'
import { SortableRows, type SortablePlace } from './SortableRows'

/** Rows dragged into a new order. Drag one: a line in the gap shows where it lands, and none where it already is. */
const meta = {
  title: 'Page structure/SortableRows',
  component: SortableRows,
  decorators: [(Story) => <div className="w-[280px]"><Story /></div>],
} satisfies Meta<typeof SortableRows>

export default meta
type Story = StoryObj<typeof meta>

const START = ['Item one', 'Item two', 'Item three', 'Item four']

/** The order as a list keeps it: the moved one put after the row before its new place. */
function useOrder(start: string[]) {
  const [order, setOrder] = useState(start)
  const onMove = (key: string, { after }: SortablePlace) =>
    setOrder((now) => {
      const rest = now.filter((x) => x !== key)
      rest.splice(after === null ? 0 : rest.indexOf(after) + 1, 0, key)
      return rest
    })
  return [order, onMove] as const
}

/** Rows that touch, each with a grip that shows on hover. The line sits on the seam between two rows. */
export const Rows: Story = {
  args: { items: START, keyOf: (x) => String(x), renderRow: () => null, onMove: () => {} },
  render: function Render() {
    const [order, onMove] = useOrder(START)
    return (
      <SortableRows
        as="ul"
        aria-label="Items"
        items={order}
        keyOf={(x) => x}
        onMove={onMove}
        renderRow={(label) => (
          <div className="group/row flex h-8 items-center gap-2 rounded-md px-1 hover:bg-bg-hover">
            <IconGripVertical size={14} stroke={1.5} aria-hidden className="shrink-0 cursor-grab text-text-muted opacity-0 group-hover/row:opacity-100" />
            <IconSquareRounded size={16} stroke={1.5} aria-hidden className="shrink-0 text-text-secondary" />
            <span className="min-w-0 flex-1 truncate text-body-2 text-text-primary">{label}</span>
          </div>
        )}
      />
    )
  },
}

/** `gap={12}`: cards dragged whole, with no grip. The line sits in the middle of the gap. */
export const Cards: Story = {
  args: { items: START, keyOf: (x) => String(x), renderRow: () => null, onMove: () => {} },
  render: function Render() {
    const [order, onMove] = useOrder(START)
    return (
      <SortableRows
        gap={12}
        items={order}
        keyOf={(x) => x}
        onMove={onMove}
        renderRow={(label) => (
          <Card>
            <span className="text-body-2 text-text-primary">{label}</span>
          </Card>
        )}
      />
    )
  },
}

/** `end`: a last row that is not dragged; a drop on it puts the row last. */
export const WithALastPlace: Story = {
  name: 'With a last place',
  args: { items: START, keyOf: (x) => String(x), renderRow: () => null, onMove: () => {} },
  render: function Render() {
    const [order, onMove] = useOrder(START.slice(0, 3))
    return (
      <SortableRows
        as="ul"
        aria-label="Items"
        items={order}
        keyOf={(x) => x}
        onMove={onMove}
        renderRow={(label) => <div className="flex h-8 items-center px-1 text-body-2 text-text-primary">{label}</div>}
        end={<div className="flex h-8 items-center px-1 text-body-2 text-text-secondary">Label</div>}
      />
    )
  },
}

/** `enabled={false}`: a list the reader can't change. Nothing drags. */
export const ReadOnly: Story = {
  name: 'Read only',
  args: { items: START, keyOf: (x) => String(x), renderRow: () => null, onMove: () => {}, enabled: false },
  render: function Render() {
    return (
      <SortableRows
        enabled={false}
        items={START}
        keyOf={(x) => x}
        onMove={() => {}}
        renderRow={(label) => <div className="flex h-8 items-center px-1 text-body-2 text-text-primary">{label}</div>}
      />
    )
  },
}
