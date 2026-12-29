import type { Habit, HabitInput, SleepLog, SleepLogInput } from './types'
import type { Account, AuthSession } from './types'

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_ROUTINEOS_API_URL ??
  (process.env.NODE_ENV === 'production'
    ? 'https://os-1bov.onrender.com'
    : 'http://127.0.0.1:8000')

const REQUEST_TIMEOUT_MS = 60_000
let accessToken: string | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

async function request<T>(
  path: string,
  init?: RequestInit,
  includeAuthorization = true,
): Promise<T> {
  const headers = new Headers(init?.headers)
  headers.set('Content-Type', 'application/json')
  if (includeAuthorization && accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!res.ok) {
    if (res.status === 401 && includeAuthorization && accessToken) {
      window.dispatchEvent(new Event('routineos:auth-expired'))
    }
    throw new Error(`RoutineOS API ${init?.method ?? 'GET'} ${path} failed: ${res.status}`)
  }
  return res.json() as Promise<T>
}

export async function registerAccount(email: string, password: string): Promise<AuthSession> {
  return request<AuthSession>(
    '/auth/register',
    { method: 'POST', body: JSON.stringify({ email, password }) },
    false,
  )
}

export async function loginAccount(email: string, password: string): Promise<AuthSession> {
  return request<AuthSession>(
    '/auth/login',
    { method: 'POST', body: JSON.stringify({ email, password }) },
    false,
  )
}

export async function fetchCurrentAccount(): Promise<Account> {
  return request<Account>('/auth/me')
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

export async function updateHabit(id: number, input: HabitInput): Promise<Habit> {
  return request<Habit>(`/habits/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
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

export async function updateSleepLog(id: number, input: SleepLogInput): Promise<SleepLog> {
  return request<SleepLog>(`/sleep/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}
