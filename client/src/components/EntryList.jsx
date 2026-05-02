import EntryCard from './EntryCard'
import EntryForm from './EntryForm'

export default function EntryList({
  entries,
  editingId,
  onEdit,
  onDelete,
  onUpdateEntry,
  onCancelEdit,
}) {
  if (entries.length === 0) {
    return (
      <p className="empty-state">No shots logged yet. Hit "Log Shot" to start.</p>
    )
  }

  return (
    <div className="entry-list">
      {entries.map(entry =>
        editingId === entry.id ? (
          <EntryForm
            key={entry.id}
            initialValues={entry}
            onSubmit={onUpdateEntry}
            onCancel={onCancelEdit}
          />
        ) : (
          <EntryCard
            key={entry.id}
            entry={entry}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        )
      )}
    </div>
  )
}
