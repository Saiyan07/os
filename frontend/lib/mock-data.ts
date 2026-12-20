import type { Habit, SleepLog } from './types'
import { toISODate } from './format'

function lastNDates(n: number): string[] {
  const today = new Date()
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(today)
    d.setDate(today.getDate() - (n - 1 - i))
    return toISODate(d)
  })
}

const dates = lastNDates(7)

const habitRows: Omit<Habit, 'id' | 'date'>[] = [
  { steps: 8421, caffeine_mg: 180, water_ml: 2100, sleep_time_minutes: 412, screen_time_min: 265 },
  { steps: 11204, caffeine_mg: 95, water_ml: 2650, sleep_time_minutes: 468, screen_time_min: 178 },
  { steps: 6380, caffeine_mg: 290, water_ml: 1700, sleep_time_minutes: 361, screen_time_min: 342 },
  { steps: 9872, caffeine_mg: 150, water_ml: 2300, sleep_time_minutes: 441, screen_time_min: 214 },
  { steps: 12540, caffeine_mg: 60, water_ml: 2800, sleep_time_minutes: 492, screen_time_min: 152 },
  { steps: 7215, caffeine_mg: 210, water_ml: 1950, sleep_time_minutes: 398, screen_time_min: 296 },
  { steps: 6143, caffeine_mg: 100, water_ml: 1250, sleep_time_minutes: 456, screen_time_min: 187 },
]

const sleepRows: Omit<SleepLog, 'id' | 'date'>[] = [
  { bedtime: '23:48', wake_time: '07:00', deep_sleep_min: 72, rem_sleep_min: 88, light_sleep_min: 252, efficiency: 86.4 },
  { bedtime: '22:55', wake_time: '06:55', deep_sleep_min: 98, rem_sleep_min: 112, light_sleep_min: 258, efficiency: 93.1 },
  { bedtime: '00:41', wake_time: '07:05', deep_sleep_min: 48, rem_sleep_min: 69, light_sleep_min: 244, efficiency: 78.2 },
  { bedtime: '23:20', wake_time: '07:00', deep_sleep_min: 84, rem_sleep_min: 101, light_sleep_min: 256, efficiency: 89.5 },
  { bedtime: '22:40', wake_time: '07:00', deep_sleep_min: 106, rem_sleep_min: 118, light_sleep_min: 268, efficiency: 95.2 },
  { bedtime: '23:59', wake_time: '07:00', deep_sleep_min: 61, rem_sleep_min: 82, light_sleep_min: 255, efficiency: 82.7 },
  { bedtime: '23:05', wake_time: '07:00', deep_sleep_min: 91, rem_sleep_min: 104, light_sleep_min: 261, efficiency: 91.8 },
]

export const MOCK_HABITS: Habit[] = habitRows.map((row, i) => ({
  id: i + 1,
  date: dates[i],
  ...row,
}))

export const MOCK_SLEEP_LOGS: SleepLog[] = sleepRows.map((row, i) => ({
  id: i + 1,
  date: dates[i],
  ...row,
}))
