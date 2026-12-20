'use client'

import useSWR from 'swr'
import { createHabit, createSleepLog, fetchHabits, fetchSleepLogs } from './api'
import { MOCK_HABITS, MOCK_SLEEP_LOGS } from './mock-data'
import type { Fetched, Habit, HabitInput, SleepLog, SleepLogInput } from './types'

function upsertByDate<T extends { date: string }>(rows: T[], row: T): T[] {
  const next = rows.filter((r) => r.date !== row.date)
  next.push(row)
  return next.sort((a, b) => a.date.localeCompare(b.date))
}

export function useRoutineData() {
  const habits = useSWR<Fetched<Habit[]>>('/habits', fetchHabits, {
    fallbackData: { data: MOCK_HABITS, source: 'mock' },
    revalidateOnFocus: false,
  })
  const sleep = useSWR<Fetched<SleepLog[]>>('/sleep', fetchSleepLogs, {
    fallbackData: { data: MOCK_SLEEP_LOGS, source: 'mock' },
    revalidateOnFocus: false,
  })

  async function saveHabit(input: HabitInput) {
    const created = await createHabit(input)
    await habits.mutate(
      (cur) => ({
        data: upsertByDate(cur?.data ?? [], created.data),
        source: cur?.source ?? created.source,
      }),
      { revalidate: false },
    )
    return created
  }

  async function saveSleepLog(input: SleepLogInput) {
    const created = await createSleepLog(input)
    await sleep.mutate(
      (cur) => ({
        data: upsertByDate(cur?.data ?? [], created.data),
        source: cur?.source ?? created.source,
      }),
      { revalidate: false },
    )
    return created
  }

  return {
    habits: habits.data?.data ?? [],
    sleepLogs: sleep.data?.data ?? [],
    source: (habits.data?.source === 'api' && sleep.data?.source === 'api' ? 'api' : 'mock') as
      | 'api'
      | 'mock',
    isLoading: habits.isValidating || sleep.isValidating,
    saveHabit,
    saveSleepLog,
  }
}
