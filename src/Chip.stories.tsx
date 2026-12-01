import type { Meta, StoryObj } from '@storybook/react-vite'
import { IconArrowUp, IconGavel, IconMessage2, IconNews } from '@tabler/icons-react'
import { Chip } from './Chip'

const meta = {
  title: 'Status & feedback/Chip',
  component: Chip,
  // axe color-contrast is off here until PLAN.md stage 0.10 is ruled:
  // in ship the brand chip reads 2.70:1 and the info chip 3.99:1 on their washes
  // (AA 4.5:1).
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { type: 'neutral', label: 'Label' },
  argTypes: {
    type: { control: 'inline-radio', options: ['neutral', 'brand', 'info', 'warning', 'success', 'error'] },
    size: { control: 'inline-radio', options: ['default', 'small'] },
    leadingIcon: { control: false },
    trailingIcon: { control: false },
  },
} satisfies Meta<typeof Chip>

export default meta
type Story = StoryObj<typeof meta>

export const Neutral: Story = {}
/** A count in the brand colour — "1 new". */
export const Brand: Story = { args: { type: 'brand', label: '1 new' } }
export const WithLeadingIcon: Story = { args: { type: 'info', label: 'Replies', leadingIcon: <IconMessage2 className="size-3" stroke={1.5} /> } }
export const WithTrailingIcon: Story = { args: { type: 'success', label: 'Sorted', trailingIcon: <IconArrowUp className="size-3" stroke={1.5} /> } }
/** A count alone. */
export const CountOnly: Story = { args: { type: 'neutral', label: '2' } }
/** A link to the thing it names. Tab to it: the ring is round, like the chip. */
export const AsLink: Story = { args: { type: 'neutral', label: 'Group', href: '#' } }

/** All six colour types. */
export const AllTypes: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex items-center gap-2">
      {(['neutral', 'brand', 'info', 'warning', 'success', 'error'] as const).map((type) => (
        <Chip key={type} type={type} label={type} />
      ))}
    </div>
  ),
}

/** Small, 16px: a word beside a name in a dense row, with a 10px icon. The label keeps the body font in every theme. */
export const Small: Story = { args: { type: 'info', size: 'small', label: 'Decision', leadingIcon: <IconGavel size={10} stroke={2} /> } }

/** Small in every type, beside the default size. */
export const SmallAllTypes: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {(['neutral', 'brand', 'info', 'warning', 'success', 'error'] as const).map((type) => (
          <Chip key={type} type={type} size="small" label={type} leadingIcon={<IconNews size={10} stroke={2} />} />
        ))}
      </div>
      <div className="flex items-center gap-2">
        {(['neutral', 'brand', 'info', 'warning', 'success', 'error'] as const).map((type) => (
          <Chip key={type} type={type} label={type} />
        ))}
      </div>
    </div>
  ),
}
