'use client'

export type LogFilter = 'all' | 'movie' | 'series'

const TABS: { key: LogFilter; label: string }[] = [
  { key: 'all',    label: 'All'    },
  { key: 'movie',  label: 'Movies' },
  { key: 'series', label: 'Series' },
]

export default function FilterTabs({
  active,
  counts,
  onChange,
}: {
  active:   LogFilter
  counts:   Record<LogFilter, number>
  onChange: (f: LogFilter) => void
}) {
  return (
    <div className="cine-tabs">
      <div className="cine-strip">
      {TABS.map(tab => {
        const on = active === tab.key
        return (
          <button key={tab.key} type="button" className="cine-tab" aria-pressed={on} onClick={() => onChange(tab.key)}>
            {tab.label}
            <b>{counts[tab.key]}</b>
          </button>
        )
      })}
      </div>
    </div>
  )
}
