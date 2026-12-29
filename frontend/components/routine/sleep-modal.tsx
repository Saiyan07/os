'use client'

import { useEffect, useState } from 'react'
import { Field, Modal, ModalActions } from './modal'
import type { SleepLog, SleepLogInput } from '@/lib/types'

type SleepModalProps = {
  open: boolean
  onClose: () => void
  date: string
  existing?: SleepLog
  onSave: (input: SleepLogInput, existingId?: number) => Promise<unknown>
}

type SleepFormField =
  | 'date'
  | 'bedtime'
  | 'wake_time'
  | 'deep_hours'
  | 'deep_minutes'
  | 'rem_hours'
  | 'rem_minutes'
  | 'light_hours'
  | 'light_minutes'

type Errors = Partial<Record<SleepFormField, string>>

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

function getEfficiency(bedtime: string, wakeTime: string, totalSleepMinutes: number) {
  if (!TIME_RE.test(bedtime) || !TIME_RE.test(wakeTime)) return null
  const toMinutes = (value: string) => {
    const [hours, minutes] = value.split(':').map(Number)
    return hours * 60 + minutes
  }
  const timeInBed = (toMinutes(wakeTime) - toMinutes(bedtime) + 1440) % 1440
  if (timeInBed === 0 || totalSleepMinutes > timeInBed) return null
  return Math.round((totalSleepMinutes / timeInBed) * 1000) / 10
}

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

  function duration(stage: 'deep' | 'rem' | 'light') {
    const hoursKey = `${stage}_hours` as SleepFormField
    const minutesKey = `${stage}_minutes` as SleepFormField
    const hoursRaw = String(form.get(hoursKey) ?? '').trim()
    const minutesRaw = String(form.get(minutesKey) ?? '').trim()
    const hours = Number(hoursRaw)
    const minutes = Number(minutesRaw)
    if (hoursRaw === '') errors[hoursKey] = 'Required.'
    else if (!Number.isInteger(hours) || hours < 0) errors[hoursKey] = 'Enter whole hours, 0 or more.'
    if (minutesRaw === '') errors[minutesKey] = 'Required.'
    else if (!Number.isInteger(minutes) || minutes < 0 || minutes > 59)
      errors[minutesKey] = 'Enter whole minutes from 0 to 59.'
    return hours * 60 + minutes
  }

  const deep_sleep_min = duration('deep')
  const rem_sleep_min = duration('rem')
  const light_sleep_min = duration('light')
  const totalSleepMinutes = deep_sleep_min + rem_sleep_min + light_sleep_min
  if (bedtime === wake_time && TIME_RE.test(bedtime)) {
    errors.wake_time = 'Wake time must be different from bedtime.'
  } else if (getEfficiency(bedtime, wake_time, totalSleepMinutes) === null &&
      TIME_RE.test(bedtime) && TIME_RE.test(wake_time)) {
    errors.light_minutes = 'Sleep stages cannot exceed time in bed.'
  }

  const input: SleepLogInput = {
    date,
    bedtime,
    wake_time,
    deep_sleep_min,
    rem_sleep_min,
    light_sleep_min,
  }
  return Object.keys(errors).length ? { errors } : { input, errors }
}

export function SleepModal({ open, onClose, date, existing, onSave }: SleepModalProps) {
  const [errors, setErrors] = useState<Errors>({})
  const [pending, setPending] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [efficiencyPreview, setEfficiencyPreview] = useState<number | null>(() =>
    existing
      ? getEfficiency(
          existing.bedtime,
          existing.wake_time,
          existing.deep_sleep_min + existing.rem_sleep_min + existing.light_sleep_min,
        )
      : null,
  )

  useEffect(() => {
    setEfficiencyPreview(
      existing
        ? getEfficiency(
            existing.bedtime,
            existing.wake_time,
            existing.deep_sleep_min + existing.rem_sleep_min + existing.light_sleep_min,
          )
        : null,
    )
  }, [date, existing, open])

  function updateEfficiencyPreview(event: React.FormEvent<HTMLFormElement>) {
    const form = new FormData(event.currentTarget)
    const stages = ['deep', 'rem', 'light']
    let totalSleepMinutes = 0
    for (const stage of stages) {
      const hours = String(form.get(`${stage}_hours`) ?? '').trim()
      const minutes = String(form.get(`${stage}_minutes`) ?? '').trim()
      const hourValue = Number(hours)
      const minuteValue = Number(minutes)
      if (
        hours === '' ||
        minutes === '' ||
        !Number.isInteger(hourValue) ||
        hourValue < 0 ||
        !Number.isInteger(minuteValue) ||
        minuteValue < 0 ||
        minuteValue > 59
      ) {
        setEfficiencyPreview(null)
        return
      }
      totalSleepMinutes += hourValue * 60 + minuteValue
    }
    setEfficiencyPreview(
      getEfficiency(
        String(form.get('bedtime') ?? ''),
        String(form.get('wake_time') ?? ''),
        totalSleepMinutes,
      ),
    )
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const { input, errors } = parseSleep(new FormData(e.currentTarget))
    setErrors(errors)
    if (!input) return
    setPending(true)
    setSaveError('')
    try {
      await onSave(input, existing?.id)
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
      description="Saved for the morning you woke up. Sleep efficiency is calculated automatically."
    >
      <form
        key={`${date}-${existing?.id ?? 'new'}`}
        onSubmit={handleSubmit}
        onChange={updateEfficiencyPreview}
        noValidate
        className="grid grid-cols-2 gap-4 sm:grid-cols-3"
      >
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
          label="Calculated efficiency"
          name="efficiency"
          type="number"
          readOnly
          tabIndex={-1}
          value={efficiencyPreview === null ? '' : efficiencyPreview.toFixed(1)}
          placeholder="—"
          suffix="%"
          className="col-span-2 sm:col-span-1"
        />
        {(
          [
            {
              stage: 'deep',
              label: 'Deep',
              value: existing?.deep_sleep_min,
              hoursKey: 'deep_hours',
              minutesKey: 'deep_minutes',
            },
            {
              stage: 'rem',
              label: 'REM',
              value: existing?.rem_sleep_min,
              hoursKey: 'rem_hours',
              minutesKey: 'rem_minutes',
            },
            {
              stage: 'light',
              label: 'Light',
              value: existing?.light_sleep_min,
              hoursKey: 'light_hours',
              minutesKey: 'light_minutes',
            },
          ] as const
        ).map(({ stage, label, value, hoursKey, minutesKey }) => (
          <div key={stage} className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
            <p className="text-sm font-medium">{label} sleep</p>
            <div className="grid grid-cols-2 gap-2">
              <Field
                label="Hours"
                name={hoursKey}
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                required
                defaultValue={value === undefined ? 0 : Math.floor(value / 60)}
                error={errors[hoursKey]}
              />
              <Field
                label="Minutes"
                name={minutesKey}
                type="number"
                inputMode="numeric"
                min="0"
                max="59"
                step="1"
                required
                defaultValue={value === undefined ? 0 : value % 60}
                error={errors[minutesKey]}
              />
            </div>
          </div>
        ))}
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
