'use client'

import useSWR from 'swr'
import {
  createHabit,
  createSleepLog,
  fetchHabits,
  fetchSleepLogs,
  updateHabit,
  updateSleepLog,
} from './api'
import type { Habit, HabitInput, SleepLog, SleepLogInput } from './types'

function upsertByDate<T extends { date: string; id: number }>(rows: T[], row: T): T[] {
  const next = rows.filter((r) => r.date !== row.date && r.id !== row.id)
  next.push(row)
  return next.sort((a, b) => a.date.localeCompare(b.date))
}

export function useRoutineData(userId: number) {
  const habits = useSWR<Habit[]>(['/habits', userId], () => fetchHabits(), {
    revalidateOnFocus: false,
  })
  const sleep = useSWR<SleepLog[]>(['/sleep', userId], () => fetchSleepLogs(), {
    revalidateOnFocus: false,
  })

  async function saveHabit(input: HabitInput) {
    const existing = habits.data?.find((row) => row.date === input.date)
    const saved = existing
      ? await updateHabit(existing.id, input)
      : await createHabit(input)
    await habits.mutate(
      (cur) => upsertByDate(cur ?? [], saved),
      { revalidate: false },
    )
    return saved
  }

  async function saveSleepLog(input: SleepLogInput, existingId?: number) {
    const saved = existingId
      ? await updateSleepLog(existingId, input)
      : await createSleepLog(input)
    await sleep.mutate(
      (cur) => upsertByDate(cur ?? [], saved),
      { revalidate: false },
    )
    return saved
  }

  async function refresh() {
    await Promise.all([habits.mutate(), sleep.mutate()])
  }

  return {
    habits: habits.data ?? [],
    sleepLogs: sleep.data ?? [],
    error: habits.error ?? sleep.error,
    isLoading: habits.isLoading || sleep.isLoading,
    refresh,
    saveHabit,
    saveSleepLog,
  }
}
