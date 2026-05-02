import { useState, useEffect } from 'react'
import EntryForm from './components/EntryForm'
import EntryList from './components/EntryList'
import './App.css'

const STORAGE_KEY = 'espresso-journal'

export default function App() {
  const [entries, setEntries] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : []
  })
  const [editingEntry, setEditingEntry] = useState(null)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  }, [entries])

  function addEntry(entry) {
    setEntries(prev => [{ ...entry, id: Date.now().toString() }, ...prev])
    setShowForm(false)
  }

  function updateEntry(updated) {
    setEntries(prev => prev.map(e => (e.id === updated.id ? updated : e)))
    setEditingEntry(null)
  }

  function deleteEntry(id) {
    setEntries(prev => prev.filter(e => e.id !== id))
  }

  function handleEdit(entry) {
    setEditingEntry(entry)
    setShowForm(false)
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Espresso Journal</h1>
        {!showForm && !editingEntry && (
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>
            + Log Shot
          </button>
        )}
      </header>
      <main className="app-main">
        {showForm && (
          <EntryForm onSubmit={addEntry} onCancel={() => setShowForm(false)} />
        )}
        <EntryList
          entries={entries}
          editingId={editingEntry?.id}
          onEdit={handleEdit}
          onDelete={deleteEntry}
          onUpdateEntry={updateEntry}
          onCancelEdit={() => setEditingEntry(null)}
        />
      </main>
    </div>
  )
}
