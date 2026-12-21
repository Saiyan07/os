'use client'

import { Activity, ChevronLeft, ChevronRight, LogOut, Moon, Plus, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { formatLongDate } from '@/lib/format'

type HeaderProps = {
  dates: string[]
  selectedDate: string
  onSelectDate: (date: string) => void
  onLogHabits: () => void
  onLogSleep: () => void
  connectionStatus: 'loading' | 'connected' | 'error'
  accountEmail: string
  onSignOut: () => void
}

export function Header({
  dates,
  selectedDate,
  onSelectDate,
  onLogHabits,
  onLogSleep,
  connectionStatus,
  accountEmail,
  onSignOut,
}: HeaderProps) {
  const { resolvedTheme, setTheme } = useTheme()
  const index = dates.indexOf(selectedDate)
  const prev = index > 0 ? dates[index - 1] : null
  const next = index >= 0 && index < dates.length - 1 ? dates[index + 1] : null

  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Activity className="size-5" aria-hidden="true" />
        </div>
        <div className="flex flex-col">
          <h1 className="text-xl font-semibold tracking-tight">RoutineOS</h1>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span
              className={`size-1.5 rounded-full ${
                connectionStatus === 'connected'
                  ? 'bg-steps'
                  : connectionStatus === 'error'
                    ? 'bg-caffeine'
                    : 'bg-muted-foreground'
              }`}
              aria-hidden="true"
            />
            {connectionStatus === 'connected'
              ? 'Connected to API'
              : connectionStatus === 'error'
                ? 'API connection failed'
                : 'Connecting to API…'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div
          className="flex items-center rounded-full border bg-card p-1"
          role="group"
          aria-label="Select date"
        >
          <button
            type="button"
            onClick={() => prev && onSelectDate(prev)}
            disabled={!prev}
            className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
            aria-label="Previous day"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-28 text-center text-sm font-medium tabular-nums" aria-live="polite">
            {index === dates.length - 1 ? 'Today' : formatLongDate(selectedDate)}
          </span>
          <button
            type="button"
            onClick={() => next && onSelectDate(next)}
            disabled={!next}
            className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
            aria-label="Next day"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          className="flex size-10 items-center justify-center rounded-full border bg-card text-muted-foreground transition-colors hover:text-foreground"
          aria-label="Toggle dark mode"
        >
          <Sun className="size-4 dark:hidden" aria-hidden="true" />
          <Moon className="hidden size-4 dark:block" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onLogHabits}
          className="flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <Plus className="size-4" aria-hidden="true" />
          Log Habits
        </button>
        <button
          type="button"
          onClick={onLogSleep}
          className="flex h-10 items-center gap-1.5 rounded-full bg-sleep px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 dark:text-background"
        >
          <Plus className="size-4" aria-hidden="true" />
          Log Sleep
        </button>
        <div className="flex items-center gap-2 rounded-full border bg-card py-1 pl-3 pr-1">
          <span className="max-w-40 truncate text-xs text-muted-foreground" title={accountEmail}>
            {accountEmail}
          </span>
          <button
            type="button"
            onClick={onSignOut}
            className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Sign out"
          >
            <LogOut className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  )
}
