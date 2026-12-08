import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { useState } from 'react'
import { RadioGroup } from './RadioGroup'
import { Field } from './Field'

const OPTIONS = [
  { value: 'one', label: 'Item one', description: 'What choosing item one means.' },
  { value: 'two', label: 'Item two', description: 'What choosing item two means.' },
]

const meta = {
  title: 'Forms & fields/RadioGroup',
  component: RadioGroup,
  args: { value: 'one', options: OPTIONS, 'aria-label': 'Example', onChange: fn() },
  argTypes: { onChange: { control: false } },
  render: (args) => {
    const [value, setValue] = useState(args.value)
    return <RadioGroup {...args} value={value} onChange={setValue} />
  },
} satisfies Meta<typeof RadioGroup>

export default meta
type Story = StoryObj<typeof meta>

/** Two options, the first already chosen; click a row, or use the arrow keys. */
export const Default: Story = {}

/** Three options. */
export const Three: Story = {
  args: { options: [...OPTIONS, { value: 'three', label: 'Item three', description: 'What choosing item three means.' }] },
}

/** Names only, when the names say enough. */
export const NamesOnly: Story = { args: { options: OPTIONS.map(({ value, label }) => ({ value, label })) } }

export const Disabled: Story = { args: { disabled: true } }

/** In a form: the Field's label names the group. */
export const InAField: Story = {
  args: { 'aria-label': undefined },
  render: (args) => {
    const [value, setValue] = useState(args.value)
    return (
      <div className="w-96">
        <Field label="Label">
          <RadioGroup {...args} value={value} onChange={setValue} />
        </Field>
      </div>
    )
  },
}
