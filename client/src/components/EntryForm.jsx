import { useState } from 'react'
import GrindDial from './GrindDial'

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

const TASTE_OPTIONS = ['Bitter', 'Balanced', 'Sweet']
const BODY_OPTIONS = ['Thin', 'Medium', 'Full']
const ACIDITY_OPTIONS = ['Low', 'Medium', 'High']
const STARS = [1, 2, 3, 4, 5]

const defaultForm = {
  date: today(),
  roastName: '',
  inputG: '18',
  outputG: '36',
  shotTime: '',
  grind: '',
  dialIn: false,
  taste: '',
  body: '',
  acidity: '',
  rating: 0,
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
          grind: initialValues.grind ?? '',
          dialIn: initialValues.dialIn ?? false,
          taste: initialValues.taste ?? '',
          body: initialValues.body ?? '',
          acidity: initialValues.acidity ?? '',
          rating: initialValues.rating ?? 0,
        }
      : defaultForm
  )

  const ratio = calcRatio(form.inputG, form.outputG)
  const tastingRequired = !form.dialIn
  const isValid =
    form.roastName.trim() &&
    form.grind !== '' &&
    (!tastingRequired || (form.taste && form.body && form.acidity && form.rating > 0))

  function handleChange(e) {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm(prev => ({ ...prev, [e.target.name]: value }))
  }

  function setField(name, value) {
    setForm(prev => ({ ...prev, [name]: value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!isValid) return
    onSubmit({
      ...initialValues,
      date: form.date,
      roastName: form.roastName.trim(),
      inputG: parseFloat(form.inputG),
      outputG: parseFloat(form.outputG),
      shotTime: form.shotTime === '' ? '' : parseInt(form.shotTime, 10),
      ratio,
      grind: parseInt(String(form.grind), 10),
      dialIn: form.dialIn,
      taste: form.taste,
      body: form.body,
      acidity: form.acidity,
      rating: form.rating,
    })
  }

  return (
    <form className="entry-form" onSubmit={handleSubmit}>
      <h2>{initialValues ? 'Edit Shot' : 'Log a Shot'}</h2>

      {/* Top row: date and roast name */}
      <div className="form-grid">
        <label>
          Date
          <input type="date" name="date" value={form.date} onChange={handleChange} required />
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
      </div>

      {/* Mid row: shot fields on left, grind dial on right */}
      <div className="form-mid">
        <div className="form-fields-left">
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

        <div className="form-dial-col">
          <span className="form-dial-label">Grind</span>
          <GrindDial value={form.grind} onChange={v => setField('grind', v)} />
        </div>
      </div>

      <label className="checkbox-label">
        <input type="checkbox" name="dialIn" checked={form.dialIn} onChange={handleChange} />
        Dial-in shot
      </label>

      <div className={`form-section${form.dialIn ? ' form-section-disabled' : ''}`}>
        <span className="form-section-title">Tasting Notes</span>

        <div className="option-group">
          <span className="option-group-label">Taste</span>
          <div className="option-buttons">
            {TASTE_OPTIONS.map(opt => (
              <button
                key={opt}
                type="button"
                className={`btn-option${form.taste === opt ? ' selected' : ''}`}
                onClick={() => !form.dialIn && setField('taste', opt)}
                tabIndex={form.dialIn ? -1 : 0}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="option-group">
          <span className="option-group-label">Body</span>
          <div className="option-buttons">
            {BODY_OPTIONS.map(opt => (
              <button
                key={opt}
                type="button"
                className={`btn-option${form.body === opt ? ' selected' : ''}`}
                onClick={() => !form.dialIn && setField('body', opt)}
                tabIndex={form.dialIn ? -1 : 0}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="option-group">
          <span className="option-group-label">Acidity</span>
          <div className="option-buttons">
            {ACIDITY_OPTIONS.map(opt => (
              <button
                key={opt}
                type="button"
                className={`btn-option${form.acidity === opt ? ' selected' : ''}`}
                onClick={() => !form.dialIn && setField('acidity', opt)}
                tabIndex={form.dialIn ? -1 : 0}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="option-group">
          <span className="option-group-label">Rating</span>
          <div className="star-input">
            {STARS.map(star => (
              <button
                key={star}
                type="button"
                className={`star-btn${form.rating >= star ? ' filled' : ''}`}
                onClick={() => !form.dialIn && setField('rating', star)}
                tabIndex={form.dialIn ? -1 : 0}
              >
                ★
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={!isValid}>
          {initialValues ? 'Save Changes' : 'Add Shot'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
