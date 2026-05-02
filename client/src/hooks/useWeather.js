import { useState, useEffect } from 'react'

const NYC = { lat: 40.7128, lon: -74.006 }
const geocodeCache = new Map()

async function geocode(city) {
  const key = city.toLowerCase().trim()
  if (geocodeCache.has(key)) return geocodeCache.get(key)
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
  )
  const data = await res.json()
  if (!data.results?.length) throw new Error('City not found')
  const coords = { lat: data.results[0].latitude, lon: data.results[0].longitude }
  geocodeCache.set(key, coords)
  return coords
}

function weatherUrl(lat, lon, date) {
  const ageDays = (Date.now() - new Date(date).getTime()) / 86400000
  const params = `latitude=${lat}&longitude=${lon}&start_date=${date}&end_date=${date}&hourly=temperature_2m,relative_humidity_2m&temperature_unit=fahrenheit&timezone=auto`
  return ageDays > 7
    ? `https://archive-api.open-meteo.com/v1/archive?${params}`
    : `https://api.open-meteo.com/v1/forecast?${params}`
}

function avgDaytime(hourly) {
  let tempSum = 0, humSum = 0, count = 0
  for (let i = 0; i < hourly.time.length; i++) {
    const h = parseInt(hourly.time[i].slice(11, 13))
    if (h >= 7 && h <= 19) {
      tempSum += hourly.temperature_2m[i]
      humSum += hourly.relative_humidity_2m[i]
      count++
    }
  }
  return count ? { tempF: Math.round(tempSum / count), humidity: Math.round(humSum / count) } : null
}

export function useWeather(date, city) {
  const [state, setState] = useState({ tempF: null, humidity: null, loading: false, error: null })

  useEffect(() => {
    if (!date || !city?.trim()) return
    let cancelled = false
    setState(s => ({ ...s, loading: true, error: null }))

    const cityKey = city.toLowerCase().trim()
    const coordsPromise =
      cityKey === 'new york city' || cityKey === 'nyc' || cityKey === 'new york'
        ? Promise.resolve(NYC)
        : geocode(city)

    coordsPromise
      .then(({ lat, lon }) => fetch(weatherUrl(lat, lon, date)))
      .then(r => r.json())
      .then(data => {
        if (cancelled) return
        const result = data.hourly ? avgDaytime(data.hourly) : null
        setState({ tempF: result?.tempF ?? null, humidity: result?.humidity ?? null, loading: false, error: null })
      })
      .catch(err => {
        if (!cancelled) setState({ tempF: null, humidity: null, loading: false, error: err.message })
      })

    return () => { cancelled = true }
  }, [date, city])

  return state
}
