export type Habit = {
  id: number
  date: string
  steps: number
  caffeine_mg: number
  water_ml: number
  sleep_time_minutes: number
  screen_time_min: number | null
}

export type SleepLog = {
  id: number
  date: string
  bedtime: string
  wake_time: string
  deep_sleep_min: number
  rem_sleep_min: number
  light_sleep_min: number
  efficiency: number
}

export type HabitInput = Omit<Habit, 'id'>
export type SleepLogInput = Omit<SleepLog, 'id' | 'efficiency'>

export type Account = {
  id: number
  email: string
}

export type AuthSession = {
  access_token: string
  token_type: 'bearer'
  user: Account
}

export const GOALS = {
  steps: 10000,
  water_ml: 2500,
  caffeine_mg: 200,
  screen_time_min: 240,
  sleep_minutes: 480,
} as const
