import EntryCard from './EntryCard'

export default function EntryList({ entries, onEdit, onDelete, columns }) {
  if (entries.length === 0) {
    return (
      <p className="empty-state">
        No shots logged yet. Go to <strong>Log</strong> to add your first.
      </p>
    )
  }

  return (
    <div
      className="entry-list"
      style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
    >
      {entries.map(entry => (
        <EntryCard
          key={entry.id}
          entry={entry}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}
