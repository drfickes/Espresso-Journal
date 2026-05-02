export default function EntryCard({ entry, onEdit, onDelete }) {
  const { id, date, roastName, inputG, outputG, shotTime, ratio } = entry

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
          <h3 className="entry-roast">{roastName}</h3>
        </div>
        <div className="entry-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => onEdit(entry)}>
            Edit
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => onDelete(id)}>
            Delete
          </button>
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
      </div>
    </div>
  )
}
