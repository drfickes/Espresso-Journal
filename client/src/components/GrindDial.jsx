import { useRef, useEffect } from 'react'

const CX = 110
const CY = 110
const R = 75
const SVG_SIZE = 220

function polarToXY(r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: CX + r * Math.cos(rad),
    y: CY + r * Math.sin(rad),
  }
}

function valueToAngle(v) {
  // 0 = 270° (left), 40 = 90° (right), sweeping through bottom (180°)
  return 270 - (v / 40) * 180
}

function posToValue(svgX, svgY) {
  const dx = svgX - CX
  const dy = svgY - CY
  // atan2 in SVG (y-down) gives angle clockwise from east; +90 converts to clockwise from top
  let cwFromTop = Math.atan2(dy, dx) * (180 / Math.PI) + 90
  if (cwFromTop < 0) cwFromTop += 360
  if (cwFromTop >= 360) cwFromTop -= 360
  // Valid arc: 90° (right/40) to 270° (left/0) through 180° (bottom/20)
  const clamped = Math.max(90, Math.min(270, cwFromTop))
  return Math.round((270 - clamped) / 180 * 40)
}

const MINOR_TICKS = [2, 4, 6, 8, 12, 14, 16, 18, 22, 24, 26, 28, 32, 34, 36, 38]
const MAJOR_TICKS = [0, 10, 20, 30, 40]

export default function GrindDial({ value, onChange }) {
  const svgRef = useRef(null)
  const isDragging = useRef(false)
  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  })

  const hasValue = value !== '' && value != null
  const num = hasValue ? Math.max(0, Math.min(40, Number(value))) : 0
  const angle = valueToAngle(num)
  const tipPt = polarToXY(60, angle)
  const tailPt = polarToXY(-12, angle)

  const arcStart = polarToXY(R, 270)
  const arcEnd = polarToXY(R, 90)
  const arcPath = `M ${arcStart.x.toFixed(1)} ${arcStart.y.toFixed(1)} A ${R} ${R} 0 0 1 ${arcEnd.x.toFixed(1)} ${arcEnd.y.toFixed(1)}`

  function getEventCoords(e) {
    const rect = svgRef.current.getBoundingClientRect()
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY
    return {
      x: (clientX - rect.left) * (SVG_SIZE / rect.width),
      y: (clientY - rect.top) * (SVG_SIZE / rect.height),
    }
  }

  function handleStart(e) {
    if (e.cancelable) e.preventDefault()
    isDragging.current = true
    const { x, y } = getEventCoords(e)
    onChangeRef.current(posToValue(x, y))
  }

  useEffect(() => {
    function getCoords(e) {
      const rect = svgRef.current.getBoundingClientRect()
      const clientX = e.touches ? e.touches[0].clientX : e.clientX
      const clientY = e.touches ? e.touches[0].clientY : e.clientY
      return {
        x: (clientX - rect.left) * (SVG_SIZE / rect.width),
        y: (clientY - rect.top) * (SVG_SIZE / rect.height),
      }
    }

    function handleMove(e) {
      if (!isDragging.current) return
      if (e.cancelable) e.preventDefault()
      const { x, y } = getCoords(e)
      onChangeRef.current(posToValue(x, y))
    }

    function handleEnd() {
      isDragging.current = false
    }

    window.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseup', handleEnd)
    window.addEventListener('touchmove', handleMove, { passive: false })
    window.addEventListener('touchend', handleEnd)

    return () => {
      window.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseup', handleEnd)
      window.removeEventListener('touchmove', handleMove)
      window.removeEventListener('touchend', handleEnd)
    }
  }, [])

  function handleInputChange(e) {
    const v = e.target.value
    if (v === '') { onChange(''); return }
    const n = parseInt(v, 10)
    if (!isNaN(n)) onChange(Math.max(0, Math.min(40, n)))
  }

  return (
    <div className="grind-dial-wrapper">
      <svg
        ref={svgRef}
        width={SVG_SIZE}
        height={SVG_SIZE}
        viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
        onMouseDown={handleStart}
        onTouchStart={handleStart}
        style={{ cursor: 'grab', userSelect: 'none', display: 'block' }}
      >
        {/* Full circle outline */}
        <circle
          cx={CX} cy={CY} r={R}
          fill="none"
          stroke="var(--border)"
          strokeWidth="1"
        />

        {/* Arc track (bottom half) */}
        <path
          d={arcPath}
          fill="none"
          stroke="var(--border)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Minor tick dots on arc */}
        {MINOR_TICKS.map(v => {
          const pt = polarToXY(R, valueToAngle(v))
          return (
            <circle key={v} cx={pt.x} cy={pt.y} r="2.5"
              fill="var(--text)" opacity="0.35" />
          )
        })}

        {/* Major tick lines and labels */}
        {MAJOR_TICKS.map(v => {
          const a = valueToAngle(v)
          const outer = polarToXY(R, a)
          const inner = polarToXY(R - 14, a)
          const label = polarToXY(R + 16, a)
          return (
            <g key={v}>
              <line
                x1={outer.x} y1={outer.y}
                x2={inner.x} y2={inner.y}
                stroke="var(--text-strong)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <text
                x={label.x}
                y={label.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="10"
                fontFamily="system-ui, sans-serif"
                fill="var(--text)"
                style={{ pointerEvents: 'none', userSelect: 'none' }}
              >
                {v}
              </text>
            </g>
          )
        })}

        {/* Needle */}
        <line
          x1={tailPt.x} y1={tailPt.y}
          x2={tipPt.x} y2={tipPt.y}
          stroke="var(--espresso)"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity={hasValue ? 1 : 0.25}
        />

        {/* Hub */}
        <circle
          cx={CX} cy={CY} r="5"
          fill="var(--surface)"
          stroke="var(--espresso)"
          strokeWidth="2"
          opacity={hasValue ? 1 : 0.25}
        />
      </svg>

      <input
        className="grind-dial-input"
        type="number"
        min="0"
        max="40"
        step="1"
        value={value ?? ''}
        onChange={handleInputChange}
        placeholder="—"
      />
    </div>
  )
}
