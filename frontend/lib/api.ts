import type { Habit, HabitInput, SleepLog, SleepLogInput } from './types'

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_ROUTINEOS_API_URL ?? 'http://127.0.0.1:8000'

const REQUEST_TIMEOUT_MS = 2000

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!res.ok) {
    throw new Error(`RoutineOS API ${init?.method ?? 'GET'} ${path} failed: ${res.status}`)
  }
  return res.json() as Promise<T>
}

function sortByDate<T extends { date: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => a.date.localeCompare(b.date))
}

/** GET /habits */
export async function fetchHabits(): Promise<Habit[]> {
  const data = await request<Habit[]>('/habits')
  return sortByDate(data)
}

/** POST /habits */
export async function createHabit(input: HabitInput): Promise<Habit> {
  return request<Habit>('/habits', { method: 'POST', body: JSON.stringify(input) })
}

/** GET /sleep */
export async function fetchSleepLogs(): Promise<SleepLog[]> {
  const data = await request<SleepLog[]>('/sleep')
  return sortByDate(data)
}

/** POST /sleep */
export async function createSleepLog(input: SleepLogInput): Promise<SleepLog> {
  return request<SleepLog>('/sleep', { method: 'POST', body: JSON.stringify(input) })
}
