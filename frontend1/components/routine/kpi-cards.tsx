import { Coffee, Droplets, Footprints, MonitorSmartphone, MoonStar } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { ProgressRing } from './progress-ring'
import { EfficiencyPill } from './efficiency-pill'
import { formatDuration } from '@/lib/format'
import { GOALS, type Habit, type SleepLog } from '@/lib/types'

type KpiCardsProps = {
  habit?: Habit
  sleep?: SleepLog
}

type KpiProps = {
  label: string
  icon: LucideIcon
  color: string
  textClass: string
  value: string
  unit?: string
  caption: string
  progress: number
  badge?: React.ReactNode
}

function Kpi({ label, icon: Icon, color, textClass, value, unit, caption, progress, badge }: KpiProps) {
  return (
    <article className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className={`size-4 ${textClass}`} aria-hidden="true" />
          <h2 className="text-sm font-medium text-muted-foreground">{label}</h2>
        </div>
        {badge}
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-2xl font-semibold tracking-tight tabular-nums">
            {value}
            {unit && <span className="ml-1 text-sm font-medium text-muted-foreground">{unit}</span>}
          </p>
          <p className="text-xs text-muted-foreground">{caption}</p>
        </div>
        <ProgressRing value={progress} color={color} size={48} stroke={5}>
          <span className="text-[10px] font-semibold tabular-nums">
            {Math.round(Math.min(progress, 9.99) * 100)}%
          </span>
        </ProgressRing>
      </div>
    </article>
  )
}

export function KpiCards({ habit, sleep }: KpiCardsProps) {
  const steps = habit?.steps ?? 0
  const water = habit?.water_ml ?? 0
  const caffeine = habit?.caffeine_mg ?? 0
  const screen = habit?.screen_time_min ?? null
  const sleepTotal = sleep
    ? sleep.deep_sleep_min + sleep.rem_sleep_min + sleep.light_sleep_min
    : (habit?.sleep_time_minutes ?? 0)

  const overCaffeine = caffeine > GOALS.caffeine_mg

  return (
    <section
      aria-label="Daily summary"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
    >
      <Kpi
        label="Steps"
        icon={Footprints}
        color="var(--steps)"
        textClass="text-steps"
        value={steps.toLocaleString()}
        caption={`Goal ${GOALS.steps.toLocaleString()}`}
        progress={steps / GOALS.steps}
      />
      <Kpi
        label="Water"
        icon={Droplets}
        color="var(--water)"
        textClass="text-water"
        value={water.toLocaleString()}
        unit="ml"
        caption={`Goal ${GOALS.water_ml.toLocaleString()} ml`}
        progress={water / GOALS.water_ml}
      />
      <Kpi
        label="Caffeine"
        icon={Coffee}
        color={overCaffeine ? 'var(--screen)' : 'var(--caffeine)'}
        textClass="text-caffeine"
        value={caffeine.toLocaleString()}
        unit="mg"
        caption={
          overCaffeine
            ? `${caffeine - GOALS.caffeine_mg} mg over limit`
            : `${GOALS.caffeine_mg - caffeine} mg under limit`
        }
        progress={caffeine / GOALS.caffeine_mg}
      />
      <Kpi
        label="Screen Time"
        icon={MonitorSmartphone}
        color="var(--screen)"
        textClass="text-screen"
        value={formatDuration(screen)}
        caption={`Budget ${formatDuration(GOALS.screen_time_min)}`}
        progress={(screen ?? 0) / GOALS.screen_time_min}
      />
      <Kpi
        label="Sleep"
        icon={MoonStar}
        color="var(--sleep)"
        textClass="text-sleep"
        value={formatDuration(sleepTotal)}
        caption={`Goal ${formatDuration(GOALS.sleep_minutes)}`}
        progress={sleepTotal / GOALS.sleep_minutes}
        badge={sleep ? <EfficiencyPill value={sleep.efficiency} /> : undefined}
      />
    </section>
  )
}
