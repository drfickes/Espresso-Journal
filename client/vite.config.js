import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

// Resolve .env from the worktree root (one level above client/)
const __dirname = path.dirname(fileURLToPath(import.meta.url))

// ─────────────────────────────────────────────────────────────────────────────
// WordPress publish plugin — active. Requires WP_ACCESS_TOKEN and WP_SITE in .env
// ─────────────────────────────────────────────────────────────────────────────

const TD_STYLE = 'border:1px solid #e2e8f0;padding:6px 12px;font-size:14px;'
const TH_STYLE = 'border:1px solid #e2e8f0;padding:6px 12px;font-size:13px;font-weight:600;background:#f8fafc;text-align:left;'
const TBL_STYLE = 'border-collapse:collapse;width:100%;margin-top:8px;'

function td(val) { return `<td style="${TD_STYLE}">${val ?? ''}</td>` }
function th(val) { return `<th style="${TH_STYLE}">${val}</th>` }

function buildPostContent(draft, entries) {
  const allEntries = [...entries].sort((a, b) => a.date.localeCompare(b.date))
  const tasted   = entries.filter(e => !e.dialIn && e.rating > 0)
  const dialIns  = entries.filter(e => e.dialIn)
  const topShots = tasted.filter(e => e.rating >= 4)

  // Draft text → clean paragraphs (first line is the title, skip it)
  const draftHtml = draft.split('\n\n').slice(1)
    .map(p => `<p>${p.trim()}</p>`)
    .join('\n')

  // Shot log
  const shotCols = ['Date', 'Grind', 'Taste', 'Body', 'Acidity', 'Rating', 'Ratio', 'Time']
  const shotRows = allEntries.map(e => {
    const stars = e.dialIn ? '' : '★'.repeat(e.rating || 0) + '☆'.repeat(5 - (e.rating || 0))
    return '<tr>' + [
      e.date,
      e.grind,
      e.dialIn ? '<em>dial-in</em>' : (e.taste || ''),
      e.dialIn ? '' : (e.body || ''),
      e.dialIn ? '' : (e.acidity || ''),
      stars,
      e.ratio || '',
      e.shotTime ? e.shotTime + 's' : '',
    ].map(td).join('') + '</tr>'
  }).join('\n')

  const shotTable = [
    `<table style="${TBL_STYLE}">`,
    '<thead><tr>' + shotCols.map(th).join('') + '</tr></thead>',
    '<tbody>',
    shotRows,
    '</tbody>',
    '</table>',
  ].join('\n')

  // Best parameters
  let bestParamsHtml = ''
  if (topShots.length > 0) {
    const avgGrind  = Math.round(topShots.reduce((s, e) => s + e.grind, 0) / topShots.length)
    const ratioVals = topShots.map(e => parseFloat(e.ratio?.split(':')[1])).filter(r => !isNaN(r))
    const avgRatio  = ratioVals.length ? (ratioVals.reduce((s, r) => s + r, 0) / ratioVals.length).toFixed(1) : null
    const timeVals  = topShots.filter(e => e.shotTime).map(e => Number(e.shotTime))
    const avgTime   = timeVals.length ? Math.round(timeVals.reduce((s, t) => s + t, 0) / timeVals.length) : null
    const avgRating = (topShots.reduce((s, e) => s + e.rating, 0) / topShots.length).toFixed(1)

    const paramCols = ['Grind', 'Ratio', ...(avgTime ? ['Time'] : []), 'Avg Rating', 'Shots']
    const paramVals = [avgGrind, avgRatio ? '1:' + avgRatio : '', ...(avgTime ? [avgTime + 's'] : []), avgRating + '/5', topShots.length]

    bestParamsHtml = [
      '\n<h3>Best Parameters (rated 4+)</h3>',
      `<table style="${TBL_STYLE}">`,
      '<thead><tr>' + paramCols.map(th).join('') + '</tr></thead>',
      '<tbody><tr>' + paramVals.map(td).join('') + '</tr></tbody>',
      '</table>',
    ].join('\n')
  }

  // Stats
  const avgRating  = tasted.length ? (tasted.reduce((s, e) => s + e.rating, 0) / tasted.length).toFixed(1) : null
  const tasteCount = {}
  tasted.forEach(e => { if (e.taste) tasteCount[e.taste] = (tasteCount[e.taste] || 0) + 1 })
  const tasteSummary = Object.entries(tasteCount).sort((a, b) => b[1] - a[1]).map(([t, c]) => `${t} (${c})`).join(', ')
  const statsParts = [
    `${entries.length} shots (${dialIns.length} dial-in, ${tasted.length} tasted)`,
    avgRating ? `avg rating ${avgRating}/5` : null,
    tasteSummary ? `taste: ${tasteSummary}` : null,
  ].filter(Boolean)

  return [
    draftHtml,
    '<hr>',
    '<h3>Shot Log</h3>',
    shotTable,
    bestParamsHtml,
    `<p><em>${statsParts.join(' &middot; ')}</em></p>`,
  ].join('\n\n')
}

function publishPlugin(env) {
  return {
    name: 'espresso-publish',
    configureServer(server) {
      // Debug endpoint — remove before shipping
      server.middlewares.use('/api/debug-wp', async (req, res) => {
        const token = env.WP_ACCESS_TOKEN ?? ''
        const site  = env.WP_SITE ?? ''
        // Test the token against WordPress.com
        let wpStatus = null
        let wpError  = null
        try {
          const r = await fetch('https://public-api.wordpress.com/rest/v1.1/me', {
            headers: { Authorization: `Bearer ${token}` },
          })
          wpStatus = r.status
          if (!r.ok) wpError = (await r.json()).error ?? 'unknown'
        } catch (e) {
          wpError = e.message
        }
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({
          tokenLength: token.length,
          tokenPreview: token.slice(0, 6) + '…',
          site,
          wpStatus,
          wpError,
        }))
      })

      server.middlewares.use('/api/publish', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return }
        const chunks = []
        req.on('data', c => chunks.push(c))
        req.on('end', async () => {
          try {
            const { title, draft, entries } = JSON.parse(Buffer.concat(chunks).toString())
            const content = buildPostContent(draft, entries)

            // WordPress.com REST API v1.1 — correct endpoint for .com hosted sites
            const wpRes = await fetch(
              `https://public-api.wordpress.com/rest/v1.1/sites/${env.WP_SITE}/posts/new`,
              {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${env.WP_ACCESS_TOKEN}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ title, content, status: 'draft' }),
              }
            )

            const body = await wpRes.json()
            if (!wpRes.ok) {
              res.statusCode = wpRes.status
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: body.message ?? body.error ?? 'WordPress API error' }))
              return
            }

            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({
              id: body.ID,
              editLink: `https://wordpress.com/post/${env.WP_SITE}/${body.ID}`,
            }))
          } catch (err) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: err.message }))
          }
        })
      })
    },
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Claude API plugin — uncomment when ready to use the real Claude API.
//
// Requires: npm install @anthropic-ai/sdk   (in client/)
// Requires: ANTHROPIC_API_KEY in .env
//
// import Anthropic from '@anthropic-ai/sdk'
//
// function buildPrompt(roast, entries, tone, includes) { ... }  // see feat/generate-draft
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
  const env = loadEnv(mode, path.resolve(__dirname, '..'), '')

  return {
    plugins: [
      react(),
      publishPlugin(env),
      // apiPlugin(env),   // uncomment when ready to use Claude API
    ],
  }
})
