export default function EntryCard({ entry, onEdit, onDelete }) {
  const { id, date, roastName, inputG, outputG, shotTime, ratio, grind, dialIn, taste, body, acidity, rating } = entry

  const displayDate = new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

  return (
    <div className="entry-card">
      <div className="entry-card-header">
        <div>
          <span className="entry-date">{displayDate}</span>
          <h3 className="entry-roast">
            {roastName}
            {dialIn && <span className="dial-in-badge">Dial-in</span>}
          </h3>
        </div>
        <div className="entry-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => onEdit(entry)}>Edit</button>
          <button className="btn btn-danger btn-sm" onClick={() => onDelete(id)}>Delete</button>
        </div>
      </div>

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
          <span className="stat-value">{shotTime !== '' && shotTime != null ? `${shotTime}s` : '—'}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Ratio</span>
          <span className="stat-value">{ratio || '—'}</span>
        </div>
        {grind != null && grind !== '' && (
          <div className="stat">
            <span className="stat-label">Grind</span>
            <span className="stat-value">{grind}</span>
          </div>
        )}
        {rating > 0 && (
          <div className="stat">
            <span className="stat-label">Rating</span>
            <span className="stat-value entry-stars">
              {[1, 2, 3, 4, 5].map(s => (
                <span key={s} className={s <= rating ? 'star-filled' : 'star-empty'}>★</span>
              ))}
            </span>
          </div>
        )}
      </div>

      {(taste || body || acidity) && (
        <div className="entry-flavor">
          {taste && <span className="flavor-tag">{taste}</span>}
          {body && <span className="flavor-tag">{body} body</span>}
          {acidity && <span className="flavor-tag">{acidity} acidity</span>}
        </div>
      )}
    </div>
  )
}
