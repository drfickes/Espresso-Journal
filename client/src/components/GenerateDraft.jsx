import { useState, useRef, useEffect } from 'react'

// ── Roast combobox (same pattern as Dashboard) ───────

function RoastCombobox({ roasts, selected, onChange }) {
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
          placeholder="Select a roast…"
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

// ── Mock draft generator ─────────────────────────────
// Replace the body of this function with a real fetch('/api/generate', ...)
// call when ready. See vite.config.js for the server-side implementation.

async function generateDraft(roast, entries, tone, includes) {
  await new Promise(r => setTimeout(r, 1800))

  // ── Uncomment below and remove the mock return to use the real API ──
  // const res = await fetch('/api/generate', {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify({ roast, entries, tone, includes }),
  // })
  // if (!res.ok) {
  //   const err = await res.json().catch(() => ({ error: 'Unknown error' }))
  //   throw new Error(err.error ?? 'Generation failed')
  // }
  // const data = await res.json()
  // return data.draft
  // ────────────────────────────────────────────────────────────────────

  const tasted  = entries.filter(e => !e.dialIn && e.rating > 0)
  const dialIns = entries.filter(e => e.dialIn)
  const sorted  = [...tasted].sort((a, b) => a.date.localeCompare(b.date))
  const best    = [...tasted].sort((a, b) => b.rating - a.rating)[0]
  const worst   = sorted.find(e => e.rating <= 2 || e.taste === 'Bitter')
  const first   = sorted[0]

  // Chronological grind path across all entries including dial-ins
  const allByDate = [...entries].sort((a, b) => a.date.localeCompare(b.date))
  const grindPath = []
  allByDate.forEach(e => { if (!grindPath.includes(e.grind)) grindPath.push(e.grind) })

  const withWeather = tasted.filter(e => e.tempF != null)
  const avgTemp = withWeather.length
    ? Math.round(withWeather.reduce((s, e) => s + e.tempF, 0) / withWeather.length)
    : null

  const tooCoarse = best && first && first.grind > best.grind

  const paras = []

  // Para 1: opening — what the first pull was like
  if (includes.dialIn && first) {
    const rough = first.rating <= 2 || first.taste === 'Bitter' || first.acidity === 'High'
    if (rough) {
      const opener = tooCoarse
        ? `I went too coarse on the first pull.`
        : `First attempt wasn't quite there.`

      const detail = (first.taste === 'Bitter' && first.body === 'Thin')
        ? `Grind ${first.grind} came out thin and bitter, not much going on in the cup.`
        : first.taste === 'Bitter'
        ? `Grind ${first.grind} was bitter all the way through.`
        : first.acidity === 'High'
        ? `Grind ${first.grind} was sharp and acidic, hard to get through.`
        : `Grind ${first.grind} wasn't working.`

      const ratingNote = first.rating ? ` Gave it a ${first.rating}.` : ''

      const dialInNote = dialIns.length > 0
        ? ` Spent ${dialIns.length} more shot${dialIns.length > 1 ? 's' : ''} just finding the range before I had anything worth rating.`
        : ''

      paras.push(`${opener} ${detail}${ratingNote}${dialInNote}`)

    } else if (dialIns.length > 0) {
      paras.push(`Took a few shots before I had something worth rating. The bag needed a bit of work before it gave anything back.`)
    }
  }

  // Para 2: finding the grind / what changed
  if (best) {
    let p = ''

    if (first && first.grind !== best.grind) {
      const steps = Math.abs(best.grind - first.grind)
      const dir   = best.grind < first.grind ? 'finer' : 'coarser'
      p += `Going ${steps} step${steps > 1 ? 's' : ''} ${dir} made a real difference. `
    }

    const goodBits = []
    if (best.taste === 'Sweet')    goodBits.push('there was actual sweetness in it')
    if (best.taste === 'Balanced') goodBits.push('it sat balanced in a way the earlier shots hadn\'t')
    if (best.body === 'Full')      goodBits.push('good body')
    if (best.acidity === 'Low' && worst?.acidity === 'High')
                                   goodBits.push('the acidity had calmed right down')

    const timeNote = best.shotTime ? ` in ${best.shotTime} seconds` : ''

    if (goodBits.length > 0) {
      p += `Grind ${best.grind}${timeNote} and ${goodBits.join(', ')}. Gave it a ${best.rating}.`
    } else {
      p += `Grind ${best.grind} was where things started making sense. Rated it a ${best.rating}.`
    }

    paras.push(p)
  }

  // Para 3: tasting / conditions — say something that adds to, not repeats, para 2
  if (includes.tasting && best) {
    const bits = []

    if (worst?.acidity === 'High' && best?.acidity === 'Low') {
      bits.push(`The acidity that made the first shot hard to get through was completely gone once I found the right grind`)
    } else if (best.taste === 'Sweet' && best.body === 'Full') {
      bits.push(`Sweet and full-bodied when it's right`)
    } else if (best.acidity === 'Low') {
      bits.push(`Low acidity even by my usual standards`)
    }

    if (avgTemp) bits.push(`most of these were pulled around ${avgTemp}${String.fromCharCode(176)}F`)

    if (bits.length > 0) {
      const first = bits[0].charAt(0).toUpperCase() + bits[0].slice(1)
      const rest  = bits.slice(1).map(b => b.charAt(0).toUpperCase() + b.slice(1))
      paras.push([first, ...rest].join('. ') + '.')
    }
  }

  // Para 4: recipe / closing observation
  if (includes.recipe && best) {
    const ratioNote = best.ratio ? ` aiming for ${best.ratio}` : ''
    const timeNote  = best.shotTime ? ` in about ${best.shotTime} seconds` : ''
    const rangeSize = grindPath.length > 1 ? Math.max(...grindPath) - Math.min(...grindPath) : 0
    const windowNote = rangeSize > 0 && rangeSize <= 3
      ? ` It doesn't take much to fall off the right zone with this one.`
      : ''
    paras.push(`Next bag I'll start at grind ${best.grind}${ratioNote}${timeNote}.${windowNote}`)
  }

  if (paras.length === 0) {
    paras.push(sorted.length === 0
      ? `No tasted shots logged yet for ${roast}.`
      : `Early days with ${roast}. More shots needed before there's anything useful to say.`)
  }

  return `${roast}\n\n${paras.join('\n\n')}`
}

// ── Main component ───────────────────────────────────

const TONES = [
  { id: 'personal',   label: 'Personal' },
  { id: 'analytical', label: 'Analytical' },
  { id: 'enthusiast', label: 'Enthusiast' },
]

const INCLUDE_OPTIONS = [
  { id: 'dialIn',   label: 'Dial-in journey' },
  { id: 'tasting',  label: 'Tasting notes' },
  { id: 'recipe',   label: 'Best parameters' },
]

export default function GenerateDraft({ entries }) {
  const allRoasts = [...new Set(entries.map(e => e.roastName))].sort()

  const [roast,         setRoast]         = useState(null)
  const [tone,          setTone]          = useState('personal')
  const [includes,      setIncludes]      = useState({ dialIn: true, tasting: true, recipe: true })
  const [draft,         setDraft]         = useState('')
  const [draftKey,      setDraftKey]      = useState(null)
  const [generating,    setGenerating]    = useState(false)
  const [error,         setError]         = useState(null)
  const [copied,        setCopied]        = useState(false)
  const [publishing,    setPublishing]    = useState(false)
  const [publishResult, setPublishResult] = useState(null)
  const [publishError,  setPublishError]  = useState(null)

  // A key representing the current option combination
  const currentKey = roast ? `${roast}|${tone}|${JSON.stringify(includes)}` : null

  // Draft is stale when options change after generation
  const draftStale = !!(draft && draftKey && draftKey !== currentKey)

  function toggleInclude(id) {
    setIncludes(prev => ({ ...prev, [id]: !prev[id] }))
  }

  async function handleGenerate() {
    if (!roast) return
    setGenerating(true)
    setError(null)
    setDraft('')
    setPublishResult(null)
    setPublishError(null)
    try {
      const roastEntries = entries.filter(e => e.roastName === roast)
      const result = await generateDraft(roast, roastEntries, tone, includes)
      setDraft(result)
      setDraftKey(currentKey)
    } catch (err) {
      setError(err.message)
    } finally {
      setGenerating(false)
    }
  }

  async function handlePublish() {
    if (!draft || draftStale || publishing) return
    setPublishing(true)
    setPublishError(null)
    setPublishResult(null)
    try {
      const roastEntries = entries.filter(e => e.roastName === roast)
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: roast, draft, entries: roastEntries }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'WordPress API error')
      setPublishResult(data)
    } catch (err) {
      setPublishError(err.message)
    } finally {
      setPublishing(false)
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(draft).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const canGenerate = roast && !generating
  const canPublish  = !!draft && !draftStale && !publishing && !generating

  return (
    <div className="draft-page">
      <div className="draft-form">
        <h2>Generate Draft Post</h2>

        <div className="draft-options">
          <label className="draft-field">
            <span className="draft-field-label">Roast</span>
            <RoastCombobox roasts={allRoasts} selected={roast} onChange={setRoast} />
          </label>

          <label className="draft-field">
            <span className="draft-field-label">Tone</span>
            <div className="option-buttons">
              {TONES.map(t => (
                <button
                  key={t.id}
                  type="button"
                  className={`btn-option${tone === t.id ? ' selected' : ''}`}
                  onClick={() => setTone(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </label>

          <label className="draft-field">
            <span className="draft-field-label">Include</span>
            <div className="draft-checkboxes">
              {INCLUDE_OPTIONS.map(opt => (
                <label key={opt.id} className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={includes[opt.id]}
                    onChange={() => toggleInclude(opt.id)}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </label>
        </div>

        <button
          className="btn btn-primary"
          onClick={handleGenerate}
          disabled={!canGenerate}
        >
          {generating ? 'Generating…' : 'Generate Draft'}
        </button>

        {error && <div className="draft-error">{error}</div>}
      </div>

      {(draft || generating) && (
        <div className="draft-output">
          {generating ? (
            <div className="draft-loading">
              <div className="draft-spinner" />
              <span>Writing draft…</span>
            </div>
          ) : (
            <>
              <div className="draft-output-toolbar">
                <span className="draft-output-label">
                  Draft
                  {draftStale && <span className="draft-stale-badge">Options changed — regenerate to publish</span>}
                </span>
                <div className="draft-toolbar-actions">
                  <button className="btn btn-ghost btn-sm" onClick={handleCopy}>
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={handlePublish}
                    disabled={!canPublish}
                  >
                    {publishing ? 'Publishing…' : 'Publish to WordPress'}
                  </button>
                </div>
              </div>
              <textarea
                className="draft-textarea"
                value={draft}
                onChange={e => setDraft(e.target.value)}
                spellCheck
              />
              {publishResult && (
                <div className="draft-publish-success">
                  Draft saved to WordPress.{' '}
                  <a href={publishResult.editLink} target="_blank" rel="noopener noreferrer">
                    Edit in WordPress
                  </a>
                </div>
              )}
              {publishError && <div className="draft-error draft-error-inline">{publishError}</div>}
            </>
          )}
        </div>
      )}
    </div>
  )
}
