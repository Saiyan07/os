'use client'

import { useState } from 'react'
import { Header } from './header'
import { KpiCards } from './kpi-cards'
import { TrendChart } from './trend-chart'
import { SleepCard } from './sleep-card'
import { QuickLog } from './quick-log'
import { HabitModal } from './habit-modal'
import { SleepModal } from './sleep-modal'
import { HistoryTable } from './history-table'
import { useRoutineData } from '@/lib/use-routine-data'
import { toISODate } from '@/lib/format'
import type { Account, HabitInput } from '@/lib/types'

export function Dashboard({
  account,
  onSignOut,
}: {
  account: Account
  onSignOut: () => void
}) {
  const { habits, sleepLogs, error, isLoading, refresh, saveHabit, saveSleepLog } =
    useRoutineData(account.id)
  const today = toISODate(new Date())
  const dates = Array.from(new Set([...habits, ...sleepLogs].map((r) => r.date).concat(today)))
    .filter((d) => d <= today)
    .sort()

  const [selectedDate, setSelectedDate] = useState(today)
  const [modal, setModal] = useState<'habits' | 'sleep' | null>(null)
  const [quickPending, setQuickPending] = useState(false)
  const [quickError, setQuickError] = useState('')

  const habit = habits.find((h) => h.date === selectedDate)
  const sleep = sleepLogs.find((s) => s.date === selectedDate)

  async function quickAdd(field: 'water_ml' | 'caffeine_mg', amount: number) {
    setQuickPending(true)
    setQuickError('')
    const base: HabitInput = habit
      ? {
          date: habit.date,
          steps: habit.steps,
          caffeine_mg: habit.caffeine_mg,
          water_ml: habit.water_ml,
          sleep_time_minutes: habit.sleep_time_minutes,
          screen_time_min: habit.screen_time_min,
        }
      : {
          date: selectedDate,
          steps: 0,
          caffeine_mg: 0,
          water_ml: 0,
          sleep_time_minutes: sleep
            ? sleep.deep_sleep_min + sleep.rem_sleep_min + sleep.light_sleep_min
            : 0,
          screen_time_min: null,
        }
    try {
      await saveHabit({ ...base, [field]: base[field] + amount })
    } catch (error) {
      setQuickError(error instanceof Error ? error.message : 'Could not save this entry.')
    } finally {
      setQuickPending(false)
    }
  }

  const connectionStatus = isLoading ? 'loading' : error ? 'error' : 'connected'

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <Header
        dates={dates}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onLogHabits={() => setModal('habits')}
        onLogSleep={() => setModal('sleep')}
        connectionStatus={connectionStatus}
        accountEmail={account.email}
        onSignOut={onSignOut}
      />

      {error && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-caffeine/40 bg-caffeine/10 px-4 py-3 text-sm"
          role="alert"
        >
          <span>
            Could not load your entries from the API. Check your connection and try again.
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="font-medium underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}
      {quickError && (
        <p className="rounded-xl border border-caffeine/40 bg-caffeine/10 px-4 py-3 text-sm" role="alert">
          {quickError}
        </p>
      )}

      <KpiCards habit={habit} sleep={sleep} />

      <QuickLog
        habit={habit}
        selectedDate={selectedDate}
        onAdd={quickAdd}
        pending={quickPending}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <TrendChart habits={habits} sleepLogs={sleepLogs} selectedDate={selectedDate} />
        <SleepCard sleep={sleep} habit={habit} onLogSleep={() => setModal('sleep')} />
      </div>

      <HistoryTable habits={habits} sleepLogs={sleepLogs} />

      <HabitModal
        open={modal === 'habits'}
        onClose={() => setModal(null)}
        date={selectedDate}
        existing={habit}
        onSave={async (input) => {
          await saveHabit(input)
          setSelectedDate(input.date)
        }}
      />
      <SleepModal
        open={modal === 'sleep'}
        onClose={() => setModal(null)}
        date={selectedDate}
        existing={sleep}
        onSave={async (input, existingId) => {
          await saveSleepLog(input, existingId)
          setSelectedDate(input.date)
        }}
      />
    </main>
  )
}
