import { efficiencyTone } from '@/lib/format'

const toneClass = {
  good: 'bg-steps/15 text-steps',
  fair: 'bg-caffeine/15 text-caffeine',
  poor: 'bg-screen/15 text-screen',
} as const

export function EfficiencyPill({ value }: { value: number }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${toneClass[efficiencyTone(value)]}`}
    >
      {value.toFixed(0)}%<span className="sr-only"> sleep efficiency</span>
    </span>
  )
}
