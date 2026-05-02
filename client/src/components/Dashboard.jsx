import { useState, useRef, useEffect } from 'react'
import {
  ResponsiveContainer,
  BarChart, Bar,
  ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, Cell,
} from 'recharts'

const TASTE_COLORS = { Bitter: '#C0392B', Balanced: '#C4904A', Sweet: '#7B9E5E' }
const BODY_COLORS  = { Thin: '#94A3B8', Medium: '#64748B', Full: '#2C1810' }
const ACIDITY_COLORS = { Low: '#7B9E5E', Medium: '#C4904A', High: '#C0392B' }
const PALETTE = ['#C4904A', '#2C1810', '#7B9E5E', '#6B7CB5', '#B85C6E', '#5CA5B8']

function roastColor(name, allRoasts) {
  return PALETTE[allRoasts.indexOf(name) % PALETTE.length]
}

function avg(arr) {
  return arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : null
}

function parseRatio(r) {
  const parts = r?.split(':')
  return parts?.length === 2 ? parseFloat(parts[1]) : null
}

function fmtDate(dateStr) {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// ── Empty state ──────────────────────────────────────

function PanelEmpty({ message }) {
  return <div className="panel-empty"><p>{message}</p></div>
}

// ── Panel 1: Grind vs Taste ──────────────────────────

function GrindTasteChart({ entries }) {
  const tasted = entries.filter(e => !e.dialIn && e.taste && e.grind != null)
  if (tasted.length < 3) return <PanelEmpty message="Log more tasted shots to see grind vs taste trends." />

  const groups = {}
  tasted.forEach(e => {
    if (!groups[e.grind]) groups[e.grind] = { grind: e.grind, Bitter: 0, Balanced: 0, Sweet: 0 }
    groups[e.grind][e.taste]++
  })
  const data = Object.values(groups).sort((a, b) => a.grind - b.grind)

  return (
    <div className="dash-panel dash-panel-full">
      <h3 className="panel-title">Grind vs Taste Outcome</h3>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 4, right: 16, left: -16, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
          <XAxis dataKey="grind" tick={{ fontSize: 11 }} label={{ value: 'Grind setting', position: 'insideBottom', offset: -2, fontSize: 11 }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="Bitter" stackId="a" fill={TASTE_COLORS.Bitter} />
          <Bar dataKey="Balanced" stackId="a" fill={TASTE_COLORS.Balanced} />
          <Bar dataKey="Sweet" stackId="a" fill={TASTE_COLORS.Sweet} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

// ── Panel 2: Best Shot Cards ─────────────────────────

function BestShotCards({ entries }) {
  const tasted = entries.filter(e => !e.dialIn && e.rating >= 4)
  if (!tasted.length) return (
    <div className="dash-panel dash-panel-full">
      <h3 className="panel-title">Best Shot Parameters by Roast <span className="panel-sub">(rated 4+)</span></h3>
      <PanelEmpty message="No shots rated 4+ yet. Keep dialing in!" />
    </div>
  )

  const byRoast = {}
  tasted.forEach(e => {
    if (!byRoast[e.roastName]) byRoast[e.roastName] = []
    byRoast[e.roastName].push(e)
  })

  const cards = Object.entries(byRoast).map(([roast, shots]) => ({
    roast,
    grind: Math.round(avg(shots.map(s => s.grind))),
    ratio: avg(shots.map(s => parseRatio(s.ratio)))?.toFixed(1),
    shotTime: shots.some(s => s.shotTime)
      ? Math.round(avg(shots.filter(s => s.shotTime).map(s => Number(s.shotTime))))
      : null,
    count: shots.length,
  }))

  return (
    <div className="dash-panel dash-panel-full">
      <h3 className="panel-title">Best Shot Parameters by Roast <span className="panel-sub">(rated 4+)</span></h3>
      <div className="recipe-cards">
        {cards.map(c => (
          <div key={c.roast} className="recipe-card">
            <div className="recipe-roast">{c.roast}</div>
            <div className="recipe-stats">
              <div className="recipe-stat">
                <span className="recipe-stat-label">Grind</span>
                <span className="recipe-stat-value">{c.grind}</span>
              </div>
              <div className="recipe-stat">
                <span className="recipe-stat-label">Ratio</span>
                <span className="recipe-stat-value">1:{c.ratio}</span>
              </div>
              {c.shotTime && (
                <div className="recipe-stat">
                  <span className="recipe-stat-label">Time</span>
                  <span className="recipe-stat-value">{c.shotTime}s</span>
                </div>
              )}
              <div className="recipe-stat">
                <span className="recipe-stat-label">Shots</span>
                <span className="recipe-stat-value">{c.count}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Panel 3: Rating Over Time ────────────────────────

function RatingTimeChart({ entries }) {
  const tasted = entries.filter(e => !e.dialIn && e.rating > 0)
  if (tasted.length < 3) return (
    <div className="dash-panel">
      <h3 className="panel-title">Rating Over Time</h3>
      <PanelEmpty message="Log more rated shots to see your progress." />
    </div>
  )

  const allRoasts = [...new Set(tasted.map(e => e.roastName))]
  const byRoast = {}
  allRoasts.forEach(r => {
    byRoast[r] = tasted
      .filter(e => e.roastName === r)
      .map(e => ({ x: new Date(e.date + 'T12:00:00').getTime(), y: e.rating, date: e.date, roast: r }))
  })

  const allTs = tasted.map(e => new Date(e.date + 'T12:00:00').getTime())
  const minTs = Math.min(...allTs)
  const maxTs = Math.max(...allTs)

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null
    const d = payload[0].payload
    return (
      <div className="chart-tooltip">
        <div className="ct-roast">{d.roast}</div>
        <div>{fmtDate(d.date)}</div>
        <div>{'★'.repeat(d.y)}{'☆'.repeat(5 - d.y)}</div>
      </div>
    )
  }

  return (
    <div className="dash-panel">
      <h3 className="panel-title">Rating Over Time</h3>
      <ResponsiveContainer width="100%" height={200}>
        <ScatterChart margin={{ top: 4, right: 16, left: -16, bottom: 16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
          <XAxis
            dataKey="x"
            type="number"
            domain={[minTs, maxTs]}
            tickFormatter={ts => fmtDate(new Date(ts).toISOString().split('T')[0])}
            tick={{ fontSize: 10 }}
            tickCount={4}
          />
          <YAxis dataKey="y" type="number" domain={[0.5, 5.5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11 }} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {allRoasts.map(r => (
            <Scatter key={r} name={r} data={byRoast[r]} fill={roastColor(r, allRoasts)} />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  )
}

// ── Panel 4: Ratio vs Rating ─────────────────────────

function RatioRatingChart({ entries }) {
  const valid = entries
    .filter(e => !e.dialIn && e.rating > 0 && parseRatio(e.ratio) != null)
    .map(e => ({ x: parseRatio(e.ratio), y: e.rating, roast: e.roastName, date: e.date }))

  if (valid.length < 3) return (
    <div className="dash-panel">
      <h3 className="panel-title">Ratio vs Rating</h3>
      <PanelEmpty message="Log more shots to see ratio vs rating trends." />
    </div>
  )

  const allRoasts = [...new Set(valid.map(d => d.roast))]
  const byRoast = {}
  allRoasts.forEach(r => { byRoast[r] = valid.filter(d => d.roast === r) })

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null
    const d = payload[0].payload
    return (
      <div className="chart-tooltip">
        <div className="ct-roast">{d.roast}</div>
        <div>Ratio 1:{d.x}</div>
        <div>{'★'.repeat(d.y)}{'☆'.repeat(5 - d.y)}</div>
      </div>
    )
  }

  return (
    <div className="dash-panel">
      <h3 className="panel-title">Ratio vs Rating</h3>
      <ResponsiveContainer width="100%" height={200}>
        <ScatterChart margin={{ top: 4, right: 16, left: -16, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
          <XAxis
            dataKey="x"
            type="number"
            name="Ratio"
            domain={['auto', 'auto']}
            tick={{ fontSize: 11 }}
            label={{ value: 'Ratio (1:X)', position: 'insideBottom', offset: -10, fontSize: 11 }}
          />
          <YAxis dataKey="y" type="number" domain={[0.5, 5.5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11 }} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {allRoasts.map(r => (
            <Scatter key={r} name={r} data={byRoast[r]} fill={roastColor(r, allRoasts)} />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  )
}

// ── Panel 5: Taste Profile Distribution ─────────────

function TasteDistributionChart({ entries }) {
  const tasted = entries.filter(e => !e.dialIn && e.taste)
  if (tasted.length < 3) return (
    <div className="dash-panel dash-panel-full">
      <h3 className="panel-title">Taste Profile Distribution</h3>
      <PanelEmpty message="Log more tasted shots to see your flavor profile." />
    </div>
  )

  function buildDist(key, labels, colors) {
    return labels
      .map(l => ({ name: l, value: tasted.filter(e => e[key] === l).length, fill: colors[l] }))
      .filter(d => d.value > 0)
  }

  const tasteDist   = buildDist('taste',   ['Bitter', 'Balanced', 'Sweet'], TASTE_COLORS)
  const bodyDist    = buildDist('body',    ['Thin', 'Medium', 'Full'],       BODY_COLORS)
  const acidityDist = buildDist('acidity', ['Low', 'Medium', 'High'],        ACIDITY_COLORS)

  function MiniBar({ data, label }) {
    return (
      <div className="mini-bar-wrap">
        <div className="mini-bar-label">{label}</div>
        <ResponsiveContainer width="100%" height={110}>
          <BarChart data={data} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
            <Tooltip formatter={v => [v, 'shots']} />
            <Bar dataKey="value" radius={[3, 3, 0, 0]}>
              {data.map((d, i) => <Cell key={i} fill={d.fill} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    )
  }

  return (
    <div className="dash-panel dash-panel-full">
      <h3 className="panel-title">Taste Profile Distribution</h3>
      <div className="dist-grid">
        <MiniBar data={tasteDist}   label="Taste" />
        <MiniBar data={bodyDist}    label="Body" />
        <MiniBar data={acidityDist} label="Acidity" />
      </div>
    </div>
  )
}

// ── Panel 6: Dial-In Cost ────────────────────────────

function DialInCostChart({ entries }) {
  const dialInByRoast = {}
  entries.filter(e => e.dialIn).forEach(e => {
    dialInByRoast[e.roastName] = (dialInByRoast[e.roastName] || 0) + 1
  })
  const data = Object.entries(dialInByRoast)
    .map(([roast, count]) => ({ roast, count }))
    .sort((a, b) => b.count - a.count)

  if (!data.length) return (
    <div className="dash-panel">
      <h3 className="panel-title">Dial-In Shots per Roast</h3>
      <PanelEmpty message="No dial-in shots logged yet." />
    </div>
  )

  const allRoasts = data.map(d => d.roast)

  return (
    <div className="dash-panel">
      <h3 className="panel-title">Dial-In Shots per Roast</h3>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} margin={{ top: 4, right: 16, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
          <XAxis dataKey="roast" tick={{ fontSize: 11 }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="count" name="Dial-in shots" radius={[3, 3, 0, 0]}>
            {data.map((d, i) => <Cell key={i} fill={roastColor(d.roast, allRoasts)} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

// ── Roast filter combobox ────────────────────────────

function RoastFilter({ roasts, selected, onChange }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function onMouseDown(e) {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onMouseDown)
    return () => document.removeEventListener('mousedown', onMouseDown)
  }, [])

  const filtered = roasts.filter(r => r.toLowerCase().includes(query.toLowerCase()))

  function handleSelect(roast) {
    onChange(roast)
    setQuery('')
    setOpen(false)
  }

  function handleClear(e) {
    e.stopPropagation()
    onChange(null)
    setQuery('')
    setOpen(false)
  }

  return (
    <div className="roast-filter" ref={ref}>
      <div className="roast-filter-input-wrap">
        <input
          type="text"
          className="roast-filter-input"
          placeholder="All roasts"
          value={open ? query : (selected ?? '')}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => { setQuery(''); setOpen(true) }}
        />
        {selected
          ? <button className="roast-filter-clear" onClick={handleClear}>×</button>
          : <span className="roast-filter-caret">▾</span>
        }
      </div>
      {open && (
        <div className="roast-filter-dropdown">
          {filtered.length === 0
            ? <div className="roast-filter-empty">No matches</div>
            : filtered.map(r => (
              <button
                key={r}
                className={`roast-filter-option${selected === r ? ' selected' : ''}`}
                onMouseDown={e => { e.preventDefault(); handleSelect(r) }}
              >
                {r}
              </button>
            ))
          }
        </div>
      )}
    </div>
  )
}

// ── Main Dashboard ───────────────────────────────────

export default function Dashboard({ entries }) {
  const allRoasts = [...new Set(entries.map(e => e.roastName))].sort()
  const [selectedRoast, setSelectedRoast] = useState(null)

  if (!entries.length) {
    return (
      <div className="dashboard-empty">
        <p>No entries yet. Log your first shot to see insights.</p>
      </div>
    )
  }

  const filtered = selectedRoast ? entries.filter(e => e.roastName === selectedRoast) : entries

  return (
    <div className="dashboard">
      <div className="dash-filter-row">
        <RoastFilter roasts={allRoasts} selected={selectedRoast} onChange={setSelectedRoast} />
        {selectedRoast && (
          <span className="dash-filter-label">Showing: {selectedRoast}</span>
        )}
      </div>
      <GrindTasteChart entries={filtered} />
      <BestShotCards entries={filtered} />
      <div className="dash-row">
        <RatingTimeChart entries={filtered} />
        <RatioRatingChart entries={filtered} />
      </div>
      <TasteDistributionChart entries={filtered} />
      <div className="dash-row">
        <DialInCostChart entries={filtered} />
      </div>
    </div>
  )
}
