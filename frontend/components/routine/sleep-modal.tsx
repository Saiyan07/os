'use client'

import { useState } from 'react'
import { Field, Modal, ModalActions } from './modal'
import type { SleepLog, SleepLogInput } from '@/lib/types'

type SleepModalProps = {
  open: boolean
  onClose: () => void
  date: string
  existing?: SleepLog
  onSave: (input: SleepLogInput) => Promise<unknown>
}

type Errors = Partial<Record<keyof SleepLogInput, string>>

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not save sleep. Please try again.'
}

function parseSleep(form: FormData): { input?: SleepLogInput; errors: Errors } {
  const errors: Errors = {}
  const date = String(form.get('date') ?? '')
  const bedtime = String(form.get('bedtime') ?? '')
  const wake_time = String(form.get('wake_time') ?? '')
  if (!DATE_RE.test(date)) errors.date = 'Enter a valid date.'
  if (!TIME_RE.test(bedtime)) errors.bedtime = 'Enter a valid time.'
  if (!TIME_RE.test(wake_time)) errors.wake_time = 'Enter a valid time.'

  function int(key: 'deep_sleep_min' | 'rem_sleep_min' | 'light_sleep_min') {
    const raw = String(form.get(key) ?? '').trim()
    const n = Number(raw)
    if (raw === '') errors[key] = 'Required.'
    else if (!Number.isInteger(n) || n < 0) errors[key] = 'Whole number, 0 or more.'
    return n
  }

  const effRaw = String(form.get('efficiency') ?? '').trim()
  const efficiency = Number(effRaw)
  if (effRaw === '') errors.efficiency = 'Required.'
  else if (!Number.isFinite(efficiency) || efficiency < 0 || efficiency > 100)
    errors.efficiency = 'Must be between 0 and 100.'

  const input: SleepLogInput = {
    date,
    bedtime,
    wake_time,
    deep_sleep_min: int('deep_sleep_min'),
    rem_sleep_min: int('rem_sleep_min'),
    light_sleep_min: int('light_sleep_min'),
    efficiency,
  }
  return Object.keys(errors).length ? { errors } : { input, errors }
}

export function SleepModal({ open, onClose, date, existing, onSave }: SleepModalProps) {
  const [errors, setErrors] = useState<Errors>({})
  const [pending, setPending] = useState(false)
  const [saveError, setSaveError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const { input, errors } = parseSleep(new FormData(e.currentTarget))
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
      title="Log Sleep Data"
      description="Saved to the sleep_logs table, keyed to the morning you woke up."
    >
      <form key={`${date}-${existing?.id ?? 'new'}`} onSubmit={handleSubmit} noValidate className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {saveError && (
          <p className="col-span-2 text-sm text-destructive sm:col-span-3" role="alert">
            {saveError}
          </p>
        )}
        <Field
          label="Date"
          name="date"
          type="date"
          required
          defaultValue={existing?.date ?? date}
          error={errors.date}
          className="col-span-2 sm:col-span-3"
        />
        <Field
          label="Bedtime"
          name="bedtime"
          type="time"
          required
          defaultValue={existing?.bedtime ?? '23:00'}
          error={errors.bedtime}
        />
        <Field
          label="Wake time"
          name="wake_time"
          type="time"
          required
          defaultValue={existing?.wake_time ?? '07:00'}
          error={errors.wake_time}
        />
        <Field
          label="Efficiency"
          name="efficiency"
          type="number"
          inputMode="decimal"
          min="0"
          max="100"
          step="0.1"
          suffix="%"
          required
          defaultValue={existing?.efficiency}
          error={errors.efficiency}
          className="col-span-2 sm:col-span-1"
        />
        <Field
          label="Deep"
          name="deep_sleep_min"
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          suffix="min"
          required
          defaultValue={existing?.deep_sleep_min}
          error={errors.deep_sleep_min}
        />
        <Field
          label="REM"
          name="rem_sleep_min"
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          suffix="min"
          required
          defaultValue={existing?.rem_sleep_min}
          error={errors.rem_sleep_min}
        />
        <Field
          label="Light"
          name="light_sleep_min"
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          suffix="min"
          required
          defaultValue={existing?.light_sleep_min}
          error={errors.light_sleep_min}
          className="col-span-2 sm:col-span-1"
        />
        <div className="col-span-2 sm:col-span-3">
          <ModalActions
            onCancel={close}
            submitLabel="Save sleep"
            pending={pending}
            accentClass="bg-sleep text-primary-foreground dark:text-background"
          />
        </div>
      </form>
    </Modal>
  )
}
