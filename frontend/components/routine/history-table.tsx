'use client'

import { ArrowDown, ArrowUp, ArrowUpDown, Download, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EfficiencyPill } from './efficiency-pill'
import { formatDuration, formatLongDate, formatTime } from '@/lib/format'
import type { Habit, SleepLog } from '@/lib/types'

type Row = {
  date: string
  habit?: Habit
  sleep?: SleepLog
}

type SortKey = 'date' | 'steps' | 'water_ml' | 'caffeine_mg' | 'screen_time_min' | 'sleep_time_minutes' | 'efficiency'

const COLUMNS: { key: SortKey; label: string; align?: 'right' }[] = [
  { key: 'date', label: 'Date' },
  { key: 'steps', label: 'Steps', align: 'right' },
  { key: 'water_ml', label: 'Water', align: 'right' },
  { key: 'caffeine_mg', label: 'Caffeine', align: 'right' },
  { key: 'screen_time_min', label: 'Screen', align: 'right' },
  { key: 'sleep_time_minutes', label: 'Sleep', align: 'right' },
]

function sortValue(row: Row, key: SortKey): number | string {
  if (key === 'date') return row.date
  if (key === 'efficiency') return row.sleep?.efficiency ?? -1
  return row.habit?.[key] ?? -1
}

const CSV_HEADERS = [
  'date',
  'steps',
  'caffeine_mg',
  'water_ml',
  'sleep_time_minutes',
  'screen_time_min',
  'bedtime',
  'wake_time',
  'deep_sleep_min',
  'rem_sleep_min',
  'light_sleep_min',
  'efficiency',
] as const

function csvCell(v: unknown): string {
  if (v == null) return ''
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function exportCsv(rows: Row[]) {
  const lines = [CSV_HEADERS.join(',')]
  for (const r of rows) {
    const merged: Record<string, unknown> = { date: r.date, ...r.habit, ...r.sleep }
    lines.push(CSV_HEADERS.map((h) => csvCell(merged[h])).join(','))
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'routineos-history.csv'
  a.click()
  URL.revokeObjectURL(url)
}

export function HistoryTable({ habits, sleepLogs }: { habits: Habit[]; sleepLogs: SleepLog[] }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'date', dir: 'desc' })

  const rows = useMemo(() => {
    const dates = Array.from(new Set([...habits, ...sleepLogs].map((r) => r.date)))
    const joined: Row[] = dates.map((date) => ({
      date,
      habit: habits.find((h) => h.date === date),
      sleep: sleepLogs.find((s) => s.date === date),
    }))
    const q = query.trim().toLowerCase()
    const filtered = q
      ? joined.filter(
          (r) => r.date.includes(q) || formatLongDate(r.date).toLowerCase().includes(q),
        )
      : joined
    return filtered.sort((a, b) => {
      const av = sortValue(a, sort.key)
      const bv = sortValue(b, sort.key)
      const cmp = av < bv ? -1 : av > bv ? 1 : 0
      return sort.dir === 'asc' ? cmp : -cmp
    })
  }, [habits, sleepLogs, query, sort])

  function toggleSort(key: SortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }))
  }

  function SortHeader({ k, label, align }: { k: SortKey; label: string; align?: 'right' }) {
    const active = sort.key === k
    const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown
    return (
      <th
        scope="col"
        aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
        className={`px-4 py-3 font-medium ${align === 'right' ? 'text-right' : 'text-left'}`}
      >
        <button
          type="button"
          onClick={() => toggleSort(k)}
          className={`inline-flex items-center gap-1 transition-colors hover:text-foreground ${active ? 'text-foreground' : ''}`}
        >
          {label}
          <Icon className="size-3.5" aria-hidden="true" />
        </button>
      </th>
    )
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5" aria-labelledby="history-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 id="history-title" className="text-base font-semibold tracking-tight">
            History
          </h2>
          <p className="text-sm text-muted-foreground">Habits and sleep logs joined by date</p>
        </div>
        <div className="flex gap-2">
          <label className="relative flex-1 sm:w-56 sm:flex-none">
            <span className="sr-only">Search history by date</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dates…"
              className="h-9 w-full rounded-full border border-input bg-background pr-3 pl-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <button
            type="button"
            onClick={() => exportCsv(rows)}
            className="flex h-9 items-center gap-1.5 rounded-full border bg-card px-4 text-sm font-medium transition-colors hover:bg-muted"
          >
            <Download className="size-4" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="-mx-5 overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="border-y bg-muted/50 text-xs text-muted-foreground">
            <tr>
              {COLUMNS.map((c) => (
                <SortHeader key={c.key} k={c.key} label={c.label} align={c.align} />
              ))}
              <th scope="col" className="px-4 py-3 text-left font-medium">
                Bed → Wake
              </th>
              <th scope="col" className="px-4 py-3 text-left font-medium">
                Deep / REM / Light
              </th>
              <SortHeader k="efficiency" label="Efficiency" align="right" />
            </tr>
          </thead>
          <tbody className="divide-y tabular-nums">
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                  {query
                    ? `No entries match “${query}”.`
                    : 'No entries yet. Log habits or sleep to start your history.'}
                </td>
              </tr>
            )}
            {rows.map(({ date, habit, sleep }) => (
              <tr key={date} className="transition-colors hover:bg-muted/40">
                <td className="px-4 py-3 font-medium whitespace-nowrap">{formatLongDate(date)}</td>
                <td className="px-4 py-3 text-right">{habit?.steps.toLocaleString() ?? '—'}</td>
                <td className="px-4 py-3 text-right">{habit ? `${habit.water_ml.toLocaleString()} ml` : '—'}</td>
                <td className="px-4 py-3 text-right">{habit ? `${habit.caffeine_mg} mg` : '—'}</td>
                <td className="px-4 py-3 text-right">{formatDuration(habit?.screen_time_min)}</td>
                <td className="px-4 py-3 text-right">{formatDuration(habit?.sleep_time_minutes)}</td>
                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                  {sleep ? `${formatTime(sleep.bedtime)} → ${formatTime(sleep.wake_time)}` : '—'}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                  {sleep ? `${sleep.deep_sleep_min} / ${sleep.rem_sleep_min} / ${sleep.light_sleep_min}` : '—'}
                </td>
                <td className="px-4 py-3 text-right">
                  {sleep ? <EfficiencyPill value={sleep.efficiency} /> : <span className="text-muted-foreground">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
