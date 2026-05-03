import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// ─────────────────────────────────────────────────────────────────────────────
// API server plugin — uncomment when ready to use the real Claude API.
//
// Requires: npm install @anthropic-ai/sdk   (in client/)
// Requires: ANTHROPIC_API_KEY in .env at the repo root
//
// import Anthropic from '@anthropic-ai/sdk'
//
// function buildPrompt(roast, entries, tone, includes) {
//   const toneDesc = {
//     personal:    'conversational and personal, as if writing in a coffee journal for other enthusiasts',
//     analytical:  'analytical and data-driven, focusing on extraction parameters and their effects',
//     enthusiast:  'enthusiastic and evocative, like a specialty coffee reviewer',
//   }[tone] ?? 'conversational'
//
//   const tasted   = entries.filter(e => !e.dialIn && e.rating > 0)
//   const dialIns  = entries.filter(e => e.dialIn)
//   const topShots = tasted.filter(e => e.rating >= 4)
//   const sorted   = [...tasted].sort((a, b) => a.date.localeCompare(b.date))
//
//   const avgRating = tasted.length
//     ? (tasted.reduce((s, e) => s + e.rating, 0) / tasted.length).toFixed(1)
//     : 'N/A'
//   const bestGrind = topShots.length
//     ? Math.round(topShots.reduce((s, e) => s + e.grind, 0) / topShots.length)
//     : null
//   const avgRatio = topShots.length
//     ? (topShots.reduce((s, e) => {
//         const r = parseFloat(e.ratio?.split(':')[1])
//         return isNaN(r) ? s : s + r
//       }, 0) / topShots.length).toFixed(1)
//     : null
//
//   const tasteCount = {}
//   const bodyCount  = {}
//   const acidCount  = {}
//   tasted.forEach(e => {
//     if (e.taste)   tasteCount[e.taste]  = (tasteCount[e.taste]  || 0) + 1
//     if (e.body)    bodyCount[e.body]    = (bodyCount[e.body]    || 0) + 1
//     if (e.acidity) acidCount[e.acidity] = (acidCount[e.acidity] || 0) + 1
//   })
//
//   const withWeather = tasted.filter(e => e.tempF != null)
//   const avgTemp     = withWeather.length ? Math.round(withWeather.reduce((s, e) => s + e.tempF,    0) / withWeather.length) : null
//   const avgHumidity = withWeather.length ? Math.round(withWeather.reduce((s, e) => s + e.humidity, 0) / withWeather.length) : null
//
//   let p = `Write a blog post draft about a specialty coffee roast called "${roast}". Tone: ${toneDesc}.\n\n`
//   p += `## Journal data for ${roast}\n`
//   p += `Shots: ${entries.length} total (${dialIns.length} dial-in, ${tasted.length} tasted). Average rating: ${avgRating}/5.\n`
//
//   if (includes.recipe && bestGrind)
//     p += `Best parameters (rated 4+): grind ${bestGrind}, ratio 1:${avgRatio}.\n`
//
//   if (includes.dialIn && dialIns.length)
//     p += `Dial-in shots needed: ${dialIns.length}.\n`
//
//   if (includes.tasting && tasted.length) {
//     const fmt = obj => Object.entries(obj).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k} (${v}x)`).join(', ')
//     p += `Taste: ${fmt(tasteCount)}. Body: ${fmt(bodyCount)}. Acidity: ${fmt(acidCount)}.\n`
//   }
//
//   if (sorted.length) {
//     p += `\nShot log (oldest→newest):\n`
//     sorted.forEach(e => {
//       p += `- ${e.date}: grind ${e.grind}, ratio ${e.ratio}, ${e.taste || '—'}, ${e.rating}/5\n`
//     })
//   }
//
//   if (avgTemp != null) p += `\nAvg conditions: ${avgTemp}°F, ${avgHumidity}% humidity.\n`
//
//   p += `\nWrite a short blog post (3–5 paragraphs). Title is just the roast name, no subtitle.`
//   p += `\n\nVOICE AND STYLE — follow these exactly:`
//   p += `\n- Write like a person typing notes after pulling shots, not like a reviewer summarizing.`
//   p += `\n- Use specific numbers naturally in sentences. Don't lead with them like a data report.`
//   p += `\n- Short paragraphs. Mix short and longer sentences. No paragraph longer than 4 sentences.`
//   p += `\n- Do not end with a conclusion, summary, or recommendation. Just stop when the observation is done.`
//   p += `\n- Never use: "would I pull this again", "at the end of the day", "a good reminder that", "once I locked in", "which is really what you're after", "the answer is yes", "sitting comfortably", "worth noting", "the potential is there".`
//   p += `\n- No rhetorical questions used as transitions.`
//   p += `\n- Tone: ${toneDesc}.`
//   const sections = []
//   if (includes.dialIn)  sections.push('the dial-in process')
//   if (includes.tasting) sections.push('specific flavors and mouthfeel')
//   if (includes.recipe)  sections.push('what parameters to use next time')
//   if (sections.length)  p += `\nCover: ${sections.join(', ')}.`
//   p += `\nNo markdown formatting beyond the title line.`
//   return p
// }
//
// function apiPlugin(env) {
//   return {
//     name: 'espresso-api',
//     configureServer(server) {
//       server.middlewares.use('/api/generate', (req, res) => {
//         if (req.method !== 'POST') { res.statusCode = 405; res.end(); return }
//         const chunks = []
//         req.on('data', c => chunks.push(c))
//         req.on('end', async () => {
//           try {
//             const { roast, entries, tone, includes } = JSON.parse(Buffer.concat(chunks).toString())
//             const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
//             const msg = await client.messages.create({
//               model: 'claude-haiku-4-5-20251001',
//               max_tokens: 1024,
//               messages: [{ role: 'user', content: buildPrompt(roast, entries, tone, includes) }],
//             })
//             res.setHeader('Content-Type', 'application/json')
//             res.end(JSON.stringify({ draft: msg.content[0].text }))
//           } catch (err) {
//             res.statusCode = 500
//             res.end(JSON.stringify({ error: err.message }))
//           }
//         })
//       })
//     },
//   }
// }
// ─────────────────────────────────────────────────────────────────────────────

export default defineConfig(({ mode }) => {
  // const env = loadEnv(mode, process.cwd(), '')   // uncomment with apiPlugin

  return {
    plugins: [
      react(),
      // apiPlugin(env),   // uncomment when ready to use Claude API
    ],
  }
})
