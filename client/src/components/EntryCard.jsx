// Taste → hue: Bitter = olive, Balanced = amber, Sweet = peach
// Body → saturation + lightness: Thin = pale, Medium = moderate, Full = vivid
const TASTE_HUES = { Bitter: 80, Balanced: 38, Sweet: 15 }
const BODY_SAT   = { Thin: 32, Medium: 52, Full: 70 }
const BODY_LIGHT = { Thin: 88, Medium: 81, Full: 73 }

function getCardStyle(taste, body) {
  if (!taste || !body) return {}
  const hue   = TASTE_HUES[taste]
  const sat   = BODY_SAT[body]
  const light = BODY_LIGHT[body]
  return {
    background:  `hsl(${hue}, ${sat}%, ${light}%)`,
    borderColor: `hsl(${hue}, ${sat + 10}%, ${light - 12}%)`,
  }
}

export default function EntryCard({ entry, onEdit, onDelete }) {
  const {
    id, date, roastName,
    inputG, outputG, shotTime, ratio,
    grind, dialIn, taste, body, acidity, rating,
  } = entry

  const displayDate = new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })

  return (
    <div className="entry-card" style={getCardStyle(taste, body)}>

      {/* Grind badge + rating */}
      <div className="card-top">
        {grind != null && grind !== ''
          ? <span className="card-grind">Grind {grind}</span>
          : <span />
        }
        {rating > 0 && (
          <span className="card-rating">
            {[1, 2, 3, 4, 5].map(s => (
              <span key={s} className={s <= rating ? 'star-filled' : 'star-empty'}>★</span>
            ))}
          </span>
        )}
      </div>

      {/* Date + roast */}
      <div>
        <span className="entry-date">{displayDate}</span>
        <h3 className="entry-roast">
          {roastName}
          {dialIn && <span className="dial-in-badge">Dial-in</span>}
        </h3>
      </div>

      {/* Stats */}
      <div className="entry-stats">
        <div className="stat">
          <span className="stat-label">In</span>
          <span className="stat-value">{inputG}g</span>
        </div>
        <div className="stat">
          <span className="stat-label">Out</span>
          <span className="stat-value">{outputG}g</span>
        </div>
        <div className="stat">
          <span className="stat-label">Time</span>
          <span className="stat-value">
            {shotTime !== '' && shotTime != null ? `${shotTime}s` : '—'}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Ratio</span>
          <span className="stat-value">{ratio || '—'}</span>
        </div>
      </div>

      {/* Flavor tags */}
      {(taste || body || acidity) && (
        <div className="entry-flavor">
          {taste    && <span className="flavor-tag">{taste}</span>}
          {body     && <span className="flavor-tag">{body} body</span>}
          {acidity  && <span className="flavor-tag">{acidity} acidity</span>}
        </div>
      )}

      {/* Actions */}
      <div className="entry-actions">
        <button className="btn btn-ghost btn-sm" onClick={() => onEdit(entry)}>Edit</button>
        <button className="btn btn-danger btn-sm" onClick={() => onDelete(id)}>Delete</button>
      </div>

    </div>
  )
}
