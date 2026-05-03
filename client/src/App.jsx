import { useState, useEffect } from 'react'
import EntryForm from './components/EntryForm'
import EntryList from './components/EntryList'
import Dashboard from './components/Dashboard'
import GenerateDraft from './components/GenerateDraft'
import { testEntries } from './data/testEntries'
import './App.css'

const STORAGE_KEY = 'espresso-journal'

function loadEntries() {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored) {
    try {
      const parsed = JSON.parse(stored)
      if (parsed.length > 0) return parsed
    } catch {}
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(testEntries))
  return testEntries
}

export default function App() {
  const [entries, setEntries] = useState(loadEntries)
  const [editingEntry, setEditingEntry] = useState(null)
  const [activeTab, setActiveTab] = useState('journal')
  const [columns, setColumns] = useState(2)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  }, [entries])

  function addEntry(entry) {
    setEntries(prev => [{ ...entry, id: Date.now().toString() }, ...prev])
    setEditingEntry(null)
    setActiveTab('journal')
  }

  function updateEntry(updated) {
    setEntries(prev => prev.map(e => (e.id === updated.id ? updated : e)))
    setEditingEntry(null)
    setActiveTab('journal')
  }

  function deleteEntry(id) {
    setEntries(prev => prev.filter(e => e.id !== id))
  }

  function handleEdit(entry) {
    setEditingEntry(entry)
    setActiveTab('log')
  }

  function handleCancel() {
    setEditingEntry(null)
    setActiveTab('journal')
  }

  function handleTabChange(tab) {
    if (tab === 'log' && activeTab !== 'log') setEditingEntry(null)
    setActiveTab(tab)
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Espresso Journal</h1>
      </header>

      <nav className="tab-bar">
        <button
          className={`tab-btn${activeTab === 'log' ? ' active' : ''}`}
          onClick={() => handleTabChange('log')}
        >
          Log
        </button>
        <button
          className={`tab-btn${activeTab === 'journal' ? ' active' : ''}`}
          onClick={() => handleTabChange('journal')}
        >
          Journal
        </button>
        <button
          className={`tab-btn${activeTab === 'dashboard' ? ' active' : ''}`}
          onClick={() => handleTabChange('dashboard')}
        >
          Dashboard
        </button>
        <button
          className={`tab-btn${activeTab === 'draft' ? ' active' : ''}`}
          onClick={() => handleTabChange('draft')}
        >
          Generate Draft
        </button>
      </nav>

      <main className="app-main">
        {activeTab === 'log' && (
          <EntryForm
            key={editingEntry?.id ?? 'new'}
            onSubmit={editingEntry ? updateEntry : addEntry}
            onCancel={handleCancel}
            initialValues={editingEntry}
          />
        )}

        {activeTab === 'journal' && (
          <>
            <div className="journal-controls">
              <label className="columns-control">
                <span>Columns</span>
                <input
                  type="range"
                  min="1"
                  max="4"
                  step="1"
                  value={columns}
                  onChange={e => setColumns(Number(e.target.value))}
                />
                <span className="columns-value">{columns}</span>
              </label>
            </div>
            <EntryList
              entries={entries}
              onEdit={handleEdit}
              onDelete={deleteEntry}
              columns={columns}
            />
          </>
        )}
        {activeTab === 'dashboard' && (
          <Dashboard entries={entries} />
        )}
        {activeTab === 'draft' && (
          <GenerateDraft entries={entries} />
        )}
      </main>
    </div>
  )
}
