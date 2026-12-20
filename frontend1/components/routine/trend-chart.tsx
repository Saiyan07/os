'use client'

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDuration, formatShortDate } from '@/lib/format'
import type { Habit, SleepLog } from '@/lib/types'

type TrendChartProps = {
  habits: Habit[]
  sleepLogs: SleepLog[]
  selectedDate: string
}

type Point = {
  date: string
  label: string
  screen: number | null
  caffeine: number | null
  efficiency: number | null
}

const SERIES = [
  { key: 'screen', name: 'Screen time', color: 'var(--screen)', axis: 'left' },
  { key: 'caffeine', name: 'Caffeine', color: 'var(--caffeine)', axis: 'left' },
  { key: 'efficiency', name: 'Sleep efficiency', color: 'var(--sleep)', axis: 'right' },
] as const

function formatSeries(key: string, value: number) {
  if (key === 'screen') return formatDuration(value)
  if (key === 'caffeine') return `${value} mg`
  return `${value.toFixed(1)}%`
}

type TooltipPayload = { dataKey?: string | number; value?: number; color?: string }

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: TooltipPayload[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="flex min-w-40 flex-col gap-1.5 rounded-xl border bg-popover px-3 py-2.5 text-popover-foreground shadow-lg">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      {SERIES.map((s) => {
        const item = payload.find((p) => p.dataKey === s.key)
        if (item?.value == null) return null
        return (
          <div key={s.key} className="flex items-center justify-between gap-4 text-sm">
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-full" style={{ background: s.color }} />
              {s.name}
            </span>
            <span className="font-semibold tabular-nums">{formatSeries(s.key, item.value)}</span>
          </div>
        )
      })}
    </div>
  )
}

export function TrendChart({ habits, sleepLogs, selectedDate }: TrendChartProps) {
  const dates = Array.from(new Set([...habits, ...sleepLogs].map((r) => r.date)))
    .sort()
    .filter((d) => d <= selectedDate)
    .slice(-7)

  const data: Point[] = dates.map((date) => {
    const h = habits.find((r) => r.date === date)
    const s = sleepLogs.find((r) => r.date === date)
    return {
      date,
      label: formatShortDate(date),
      screen: h?.screen_time_min ?? null,
      caffeine: h?.caffeine_mg ?? null,
      efficiency: s?.efficiency ?? null,
    }
  })

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 lg:col-span-2" aria-labelledby="trend-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 id="trend-title" className="text-base font-semibold tracking-tight">
            What shapes your sleep
          </h2>
          <p className="text-sm text-muted-foreground">
            Screen time and caffeine vs. sleep efficiency, last 7 days
          </p>
        </div>
        <ul className="flex flex-wrap gap-3">
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="size-2 rounded-full" style={{ background: s.color }} aria-hidden="true" />
              {s.name}
            </li>
          ))}
        </ul>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
            <defs>
              {SERIES.map((s) => (
                <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              dy={6}
            />
            <YAxis
              yAxisId="left"
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              width={44}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[60, 100]}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              tickFormatter={(v: number) => `${v}%`}
              width={40}
            />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ stroke: 'var(--muted-foreground)', strokeDasharray: '4 4', strokeOpacity: 0.4 }}
            />
            {SERIES.map((s) => (
              <Area
                key={s.key}
                yAxisId={s.axis}
                type="monotone"
                dataKey={s.key}
                name={s.name}
                stroke={s.color}
                strokeWidth={2.25}
                fill={`url(#fill-${s.key})`}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
                connectNulls
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
