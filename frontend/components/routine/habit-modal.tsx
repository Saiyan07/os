'use client'

import { useState } from 'react'
import { Field, Modal, ModalActions } from './modal'
import type { Habit, HabitInput } from '@/lib/types'

type HabitModalProps = {
  open: boolean
  onClose: () => void
  date: string
  existing?: Habit
  onSave: (input: HabitInput) => Promise<unknown>
}

type Errors = Partial<Record<keyof HabitInput, string>>

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not save habits. Please try again.'
}

function parseHabit(form: FormData): { input?: HabitInput; errors: Errors } {
  const errors: Errors = {}
  const date = String(form.get('date') ?? '')
  if (!DATE_RE.test(date)) errors.date = 'Enter a valid date.'

  function num(key: keyof HabitInput, opts: { integer?: boolean; optional?: boolean } = {}) {
    const raw = String(form.get(key) ?? '').trim()
    if (raw === '') {
      if (opts.optional) return null
      errors[key] = 'Required.'
      return 0
    }
    const n = Number(raw)
    if (!Number.isFinite(n) || n < 0) errors[key] = 'Must be 0 or more.'
    else if (opts.integer && !Number.isInteger(n)) errors[key] = 'Must be a whole number.'
    return n
  }

  const input: HabitInput = {
    date,
    steps: num('steps', { integer: true }) ?? 0,
    caffeine_mg: num('caffeine_mg') ?? 0,
    water_ml: num('water_ml') ?? 0,
    sleep_time_minutes: num('sleep_time_minutes', { integer: true }) ?? 0,
    screen_time_min: num('screen_time_min', { optional: true }),
  }
  return Object.keys(errors).length ? { errors } : { input, errors }
}

export function HabitModal({ open, onClose, date, existing, onSave }: HabitModalProps) {
  const [errors, setErrors] = useState<Errors>({})
  const [pending, setPending] = useState(false)
  const [saveError, setSaveError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const { input, errors } = parseHabit(new FormData(e.currentTarget))
    setErrors(errors)
    if (!input) return
    setPending(true)
    setSaveError('')
    try {
      await onSave(input)
      onClose()
    } catch (error) {
      setSaveError(getErrorMessage(error))
    } finally {
      setPending(false)
    }
  }

  function close() {
    setErrors({})
    setSaveError('')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Log Daily Habits"
      description="Saved to the habitss table. Existing entries for the same date are replaced."
    >
      <form key={`${date}-${existing?.id ?? 'new'}`} onSubmit={handleSubmit} noValidate className="grid grid-cols-2 gap-4">
        {saveError && (
          <p className="col-span-2 text-sm text-destructive" role="alert">
            {saveError}
          </p>
        )}
        <Field
          label="Date"
          name="date"
          type="date"
          defaultValue={existing?.date ?? date}
          required
          error={errors.date}
          className="col-span-2"
        />
        <Field
          label="Steps"
          name="steps"
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          required
          defaultValue={existing?.steps}
          error={errors.steps}
        />
        <Field
          label="Water"
          name="water_ml"
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          suffix="ml"
          required
          defaultValue={existing?.water_ml}
          error={errors.water_ml}
        />
        <Field
          label="Caffeine"
          name="caffeine_mg"
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          suffix="mg"
          required
          defaultValue={existing?.caffeine_mg}
          error={errors.caffeine_mg}
        />
        <Field
          label="Sleep time"
          name="sleep_time_minutes"
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          suffix="min"
          required
          defaultValue={existing?.sleep_time_minutes}
          error={errors.sleep_time_minutes}
        />
        <Field
          label="Screen time (optional)"
          name="screen_time_min"
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          suffix="min"
          defaultValue={existing?.screen_time_min ?? undefined}
          error={errors.screen_time_min}
          className="col-span-2"
        />
        <div className="col-span-2">
          <ModalActions
            onCancel={close}
            submitLabel="Save habits"
            pending={pending}
            accentClass="bg-primary text-primary-foreground"
          />
        </div>
      </form>
    </Modal>
  )
}
