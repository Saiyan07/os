import { BedDouble, Lightbulb, Sunrise } from 'lucide-react'
import { EfficiencyPill } from './efficiency-pill'
import { formatDuration, formatTime } from '@/lib/format'
import { GOALS, type Habit, type SleepLog } from '@/lib/types'

type SleepCardProps = {
  sleep?: SleepLog
  habit?: Habit
  onLogSleep: () => void
}

const STAGES = [
  { key: 'deep_sleep_min', label: 'Deep', opacity: 1 },
  { key: 'rem_sleep_min', label: 'REM', opacity: 0.6 },
  { key: 'light_sleep_min', label: 'Light', opacity: 0.28 },
] as const

function buildInsight(sleep: SleepLog, habit?: Habit): string {
  const total = sleep.deep_sleep_min + sleep.rem_sleep_min + sleep.light_sleep_min
  const deepPct = total > 0 ? (sleep.deep_sleep_min / total) * 100 : 0
  const bedHour = Number(sleep.bedtime.split(':')[0])
  const lateBedtime = bedHour < 12
  const caffeine = habit?.caffeine_mg ?? 0
  const screen = habit?.screen_time_min ?? 0

  if (caffeine > GOALS.caffeine_mg && sleep.efficiency < 85) {
    return `You had ${caffeine} mg of caffeine and efficiency dipped to ${sleep.efficiency.toFixed(0)}%. Try a 2 PM caffeine cutoff tomorrow.`
  }
  if (screen > GOALS.screen_time_min && sleep.efficiency < 88) {
    return `${formatDuration(screen)} of screen time likely cost you rest. Put devices away 45 minutes before bed.`
  }
  if (deepPct < 15) {
    return `Deep sleep was only ${deepPct.toFixed(0)}% of the night. A cooler, darker room and an earlier wind-down can help.`
  }
  if (lateBedtime) {
    return `You fell asleep after midnight. Shifting bedtime 30 minutes earlier would get you closer to ${formatDuration(GOALS.sleep_minutes)}.`
  }
  if (total < GOALS.sleep_minutes - 30) {
    return `Solid quality, but you're ${formatDuration(GOALS.sleep_minutes - total)} short of your goal. Protect your bedtime tonight.`
  }
  return `Great night — ${deepPct.toFixed(0)}% deep sleep at ${sleep.efficiency.toFixed(0)}% efficiency. Keep this routine going.`
}

export function SleepCard({ sleep, habit, onLogSleep }: SleepCardProps) {
  if (!sleep) {
    return (
      <section className="flex flex-col items-start justify-center gap-3 rounded-2xl border bg-card p-5">
        <h2 className="text-base font-semibold tracking-tight">{"Last Night's Sleep"}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">No sleep data logged for this day yet.</p>
        <button
          type="button"
          onClick={onLogSleep}
          className="rounded-full bg-sleep/15 px-4 py-2 text-sm font-medium text-sleep transition-colors hover:bg-sleep/25"
        >
          Log sleep
        </button>
      </section>
    )
  }

  const total = sleep.deep_sleep_min + sleep.rem_sleep_min + sleep.light_sleep_min

  return (
    <section className="flex flex-col gap-5 rounded-2xl border bg-card p-5" aria-labelledby="sleep-title">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h2 id="sleep-title" className="text-base font-semibold tracking-tight">
            {"Last Night's Sleep"}
          </h2>
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{formatDuration(total)}</p>
        </div>
        <EfficiencyPill value={sleep.efficiency} />
      </div>

      <div className="flex flex-col gap-3">
        <div
          className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full"
          role="img"
          aria-label={`Deep ${sleep.deep_sleep_min} minutes, REM ${sleep.rem_sleep_min} minutes, Light ${sleep.light_sleep_min} minutes`}
        >
          {STAGES.map((stage) => (
            <div
              key={stage.key}
              className="h-full bg-sleep transition-[width] duration-700 ease-out"
              style={{ width: `${(sleep[stage.key] / total) * 100}%`, opacity: stage.opacity }}
            />
          ))}
        </div>
        <dl className="grid grid-cols-3 gap-2">
          {STAGES.map((stage) => (
            <div key={stage.key} className="flex flex-col gap-0.5">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span
                  className="size-2 rounded-full bg-sleep"
                  style={{ opacity: stage.opacity }}
                  aria-hidden="true"
                />
                {stage.label}
              </dt>
              <dd className="text-sm font-semibold tabular-nums">{formatDuration(sleep[stage.key])}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm">
          <BedDouble className="size-4 text-sleep" aria-hidden="true" />
          <span className="text-muted-foreground">Bed</span>
          <span className="font-medium tabular-nums">{formatTime(sleep.bedtime)}</span>
        </span>
        <span className="flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm">
          <Sunrise className="size-4 text-caffeine" aria-hidden="true" />
          <span className="text-muted-foreground">Wake</span>
          <span className="font-medium tabular-nums">{formatTime(sleep.wake_time)}</span>
        </span>
      </div>

      <div className="mt-auto flex gap-3 rounded-xl bg-sleep/10 p-3.5">
        <Lightbulb className="mt-0.5 size-4 shrink-0 text-sleep" aria-hidden="true" />
        <p className="text-sm leading-relaxed text-pretty">{buildInsight(sleep, habit)}</p>
      </div>
    </section>
  )
}
