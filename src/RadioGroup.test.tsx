// @vitest-environment jsdom
/**
 * What the RadioGroup page claims, pinned: one option is always chosen, a
 * click on the row's words chooses it, the arrow keys move and choose, a kit
 * Field's label names the group, and a busy form disables it.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RadioGroup } from './RadioGroup'
import { Field } from './Field'

afterEach(cleanup)

const OPTIONS = [
  { value: 'open', label: 'Open', description: 'Anyone can join.' },
  { value: 'private', label: 'Private', description: 'Only members see inside.' },
] as const

describe('RadioGroup', () => {
  it('shows the chosen option checked and the other not', () => {
    render(<RadioGroup value="open" onChange={() => {}} options={OPTIONS} aria-label="Who can see it" />)
    expect(screen.getByRole('radiogroup', { name: 'Who can see it' })).toBeTruthy()
    expect(screen.getByRole('radio', { name: 'Open' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('radio', { name: 'Private' }).getAttribute('aria-checked')).toBe('false')
  })

  it('names each radio by its option, and its line describes it', () => {
    render(<RadioGroup value="open" onChange={() => {}} options={OPTIONS} aria-label="Who can see it" />)
    expect(screen.getByRole('radio', { name: 'Private', description: 'Only members see inside.' })).toBeTruthy()
  })

  it('chooses an option when its words are clicked', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<RadioGroup value="open" onChange={onChange} options={OPTIONS} aria-label="Who can see it" />)
    await user.click(screen.getByText('Only members see inside.'))
    expect(onChange).toHaveBeenCalledWith('private')
  })

  it('moves and chooses with the arrow keys', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<RadioGroup value="open" onChange={onChange} options={OPTIONS} aria-label="Who can see it" />)
    await user.tab()
    expect(document.activeElement?.getAttribute('aria-checked')).toBe('true')
    await user.keyboard('{ArrowDown}')
    expect(onChange).toHaveBeenCalledWith('private')
  })

  it('is named by the label of the kit Field around it', () => {
    render(
      <Field label="Who can see it">
        <RadioGroup value="open" onChange={() => {}} options={OPTIONS} />
      </Field>,
    )
    expect(screen.getByRole('radiogroup', { name: 'Who can see it' })).toBeTruthy()
  })

  it('takes no choice when disabled', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<RadioGroup value="open" onChange={onChange} options={OPTIONS} aria-label="Who can see it" disabled />)
    await user.click(screen.getByText('Private'))
    expect(onChange).not.toHaveBeenCalled()
  })
})
