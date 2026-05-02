import { useState } from 'react'

function today() {
  return new Date().toISOString().split('T')[0]
}

function calcRatio(input, output) {
  const i = parseFloat(input)
  const o = parseFloat(output)
  if (!i || !o || i === 0) return ''
  const ratio = o / i
  return `1:${Number.isInteger(ratio) ? ratio : ratio.toFixed(1)}`
}

const defaultForm = {
  date: today(),
  roastName: '',
  inputG: '18',
  outputG: '36',
  shotTime: '',
}

export default function EntryForm({ onSubmit, onCancel, initialValues }) {
  const [form, setForm] = useState(
    initialValues
      ? {
          date: initialValues.date,
          roastName: initialValues.roastName,
          inputG: String(initialValues.inputG),
          outputG: String(initialValues.outputG),
          shotTime: initialValues.shotTime,
        }
      : defaultForm
  )

  const ratio = calcRatio(form.inputG, form.outputG)

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.roastName.trim()) return
    onSubmit({
      ...initialValues,
      date: form.date,
      roastName: form.roastName.trim(),
      inputG: parseFloat(form.inputG),
      outputG: parseFloat(form.outputG),
      shotTime: form.shotTime === '' ? '' : parseInt(form.shotTime, 10),
      ratio,
    })
  }

  return (
    <form className="entry-form" onSubmit={handleSubmit}>
      <h2>{initialValues ? 'Edit Shot' : 'Log a Shot'}</h2>
      <div className="form-grid">
        <label>
          Date
          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            required
          />
        </label>
        <label>
          Roast Name
          <input
            type="text"
            name="roastName"
            value={form.roastName}
            onChange={handleChange}
            placeholder="e.g. Hologram"
            required
          />
        </label>
        <label>
          Input (g)
          <input
            type="number"
            name="inputG"
            value={form.inputG}
            onChange={handleChange}
            step="0.1"
            min="0"
            required
          />
        </label>
        <label>
          Output (g)
          <input
            type="number"
            name="outputG"
            value={form.outputG}
            onChange={handleChange}
            step="0.1"
            min="0"
            required
          />
        </label>
        <label>
          Shot Time (s)
          <input
            type="number"
            name="shotTime"
            value={form.shotTime}
            onChange={handleChange}
            min="0"
            step="1"
            placeholder="e.g. 28"
          />
        </label>
        <label>
          Ratio
          <input type="text" value={ratio} readOnly className="input-readonly" />
        </label>
      </div>
      <div className="form-actions">
        <button type="submit" className="btn btn-primary">
          {initialValues ? 'Save Changes' : 'Add Shot'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
