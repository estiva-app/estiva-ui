import { Radio } from '@base-ui/react/radio'
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group'
import { useId } from 'react'
import { cn } from './cn'
import { useFormBusy } from './formBusy'
import { CHOICE_ROW_HOVER_CLASSES } from './looks'

/**
 * A choice between two or three named options, each with one line saying what
 * it means, and one always chosen — the default already picked (Miky, 7
 * December 2026: "radio buttons between different options with something
 * default, but it should be clear from what you are choosing"). First drawn
 * for who can see a new team, Open or Private (PRI-1's prototype, approved 7
 * December); built for PRI-4.
 *
 * On Base UI's RadioGroup and Radio, the way {@link Checkbox} is on Base UI's
 * Checkbox, with its colours: a 16px circle with the accent border and dot
 * when chosen. Each option is one row and the whole row is the target: the
 * circle, the name, and its line beneath. The arrow keys move between options
 * and choose as they go, as a radio group does; Tab enters on the chosen one.
 *
 * Inside a kit `Field`, the field's label names the group. Elsewhere, give it
 * an `aria-label`.
 *
 * Inside a busy `Form` it is disabled, and looks it (`formBusy.ts`).
 *
 * When to use it instead of a Select: the options are few, each needs its line
 * to be chosen well, and seeing them side by side is the point (Choosing.mdx).
 */
export interface RadioGroupOption<V extends string> {
  value: V
  /** The option's name: "Open", "Private". */
  label: string
  /** One line saying what choosing it means: "Anyone can join." */
  description?: string
}

export interface RadioGroupProps<V extends string> {
  value: V
  onChange: (value: V) => void
  options: readonly RadioGroupOption<V>[]
  disabled?: boolean
  'aria-label'?: string
  className?: string
}

const ROW_CLASSES = 'flex items-start gap-3 px-3 py-2 rounded-lg transition-colors'

const circleClasses = (disabled: boolean) =>
  cn(
    'mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-border-strong transition-colors',
    'data-[checked]:border-accent-primary',
    disabled && 'opacity-50 pointer-events-none',
  )

export function RadioGroup<V extends string>({ value, onChange, options, disabled: ownDisabled = false, className, ...aria }: RadioGroupProps<V>) {
  const formBusy = useFormBusy()
  const disabled = ownDisabled || formBusy
  return (
    <BaseRadioGroup
      value={value}
      onValueChange={(next) => onChange(next as V)}
      disabled={disabled}
      aria-label={aria['aria-label']}
      className={cn('flex flex-col gap-1', className)}
    >
      {options.map((option) => (
        <RadioRow key={option.value} option={option} disabled={disabled} />
      ))}
    </BaseRadioGroup>
  )
}

/** One option: the row is the radio's label, so the whole row chooses it; no fill and no pointer while disabled. */
function RadioRow<V extends string>({ option, disabled }: { option: RadioGroupOption<V>; disabled: boolean }) {
  // The radio is Base UI's `role="radio"` span, which a `<label>` around it does not name: its name and line say it.
  const id = useId()
  return (
    <label className={cn(ROW_CLASSES, !disabled && CHOICE_ROW_HOVER_CLASSES)}>
      <Radio.Root
        value={option.value}
        aria-labelledby={`${id}-name`}
        {...(option.description ? { 'aria-describedby': `${id}-line` } : {})}
        className={circleClasses(disabled)}
      >
        <Radio.Indicator className="size-2 rounded-full bg-accent-primary" />
      </Radio.Root>
      <span className="flex flex-col">
        <span id={`${id}-name`} className="text-body-2 text-text-primary">
          {option.label}
        </span>
        {option.description && (
          <span id={`${id}-line`} className="text-body-2 text-text-secondary">
            {option.description}
          </span>
        )}
      </span>
    </label>
  )
}
