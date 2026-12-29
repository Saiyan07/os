import { Coffee, Droplets, Zap } from 'lucide-react'
import { formatLongDate } from '@/lib/format'
import type { Habit } from '@/lib/types'

type QuickLogProps = {
  habit?: Habit
  selectedDate: string
  onAdd: (field: 'water_ml' | 'caffeine_mg', amount: number) => void
  pending: boolean
}

export function QuickLog({ habit, selectedDate, onAdd, pending }: QuickLogProps) {
  return (
    <section
      aria-label="Quick log"
      className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-2.5">
        <Zap className="size-4 text-muted-foreground" aria-hidden="true" />
        <h2 className="text-sm font-medium">Quick Log</h2>
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {habit
            ? `${habit.water_ml.toLocaleString()} ml water · ${habit.caffeine_mg} mg caffeine on ${formatLongDate(selectedDate)}`
            : `Nothing logged for ${formatLongDate(selectedDate)}`}
        </span>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => onAdd('water_ml', 250)}
          className="flex h-9 items-center gap-1.5 rounded-full bg-water/12 px-4 text-sm font-medium text-water transition-colors hover:bg-water/20 active:scale-95 disabled:opacity-60"
        >
          <Droplets className="size-4" aria-hidden="true" />
          +250 ml Water
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => onAdd('caffeine_mg', 50)}
          className="flex h-9 items-center gap-1.5 rounded-full bg-caffeine/12 px-4 text-sm font-medium text-caffeine transition-colors hover:bg-caffeine/20 active:scale-95 disabled:opacity-60"
        >
          <Coffee className="size-4" aria-hidden="true" />
          +50 mg Caffeine
        </button>
      </div>
    </section>
  )
}
