import { MOCK_HABITS, MOCK_SLEEP_LOGS } from './mock-data'
import type { Fetched, Habit, HabitInput, SleepLog, SleepLogInput } from './types'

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

/** GET /habits — falls back to mock data when the FastAPI server is unreachable. */
export async function fetchHabits(): Promise<Fetched<Habit[]>> {
  try {
    const data = await request<Habit[]>('/habits')
    return { data: sortByDate(data), source: 'api' }
  } catch {
    return { data: sortByDate(MOCK_HABITS), source: 'mock' }
  }
}

/** POST /habits — returns a locally-built row when the server is unreachable. */
export async function createHabit(input: HabitInput): Promise<Fetched<Habit>> {
  try {
    const data = await request<Habit>('/habits', { method: 'POST', body: JSON.stringify(input) })
    return { data, source: 'api' }
  } catch {
    return { data: { id: Date.now(), ...input }, source: 'mock' }
  }
}

/** GET /sleep */
export async function fetchSleepLogs(): Promise<Fetched<SleepLog[]>> {
  try {
    const data = await request<SleepLog[]>('/sleep')
    return { data: sortByDate(data), source: 'api' }
  } catch {
    return { data: sortByDate(MOCK_SLEEP_LOGS), source: 'mock' }
  }
}

/** POST /sleep */
export async function createSleepLog(input: SleepLogInput): Promise<Fetched<SleepLog>> {
  try {
    const data = await request<SleepLog>('/sleep', { method: 'POST', body: JSON.stringify(input) })
    return { data, source: 'api' }
  } catch {
    return { data: { id: Date.now(), ...input }, source: 'mock' }
  }
}
