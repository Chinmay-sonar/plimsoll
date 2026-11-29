// A JSON Feed of per-model price movements.
//
// The dataset is the thing nobody else has: a dated, per-model price series
// reconstructed from a package's git history and refreshed on a schedule. A feed is
// the lowest-friction way to follow it — no account, no email, no tracking, and it
// works equally well for a human reader, an RSS client and an agent that already
// found this project through SKILL.md.
//
// JSON Feed 1.1 rather than RSS: the audience here reads JSON, and the format is far
// easier to extend without breaking parsers.

import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const SITE = 'https://tokencalci.onrender.com'
const TTL_MS = 60 * 60 * 1000

let cache = null

const pct = (from, to) => ((to - from) / from) * 100
const money = (n) => '$' + (n < 0.01 ? n.toFixed(4) : n.toFixed(2))

// What changed between two dated observations of the price file.
function diffPoints(prev, curr) {
  const a = prev.models || {}
  const b = curr.models || {}
  const moved = []
  for (const [id, now] of Object.entries(b)) {
    const before = a[id]
    if (!before || !before.in || !now.in) continue
    const change = pct(before.in, now.in)
    // Sub-1% drift is usually a rounding or matcher artefact, not a price change.
    if (Math.abs(change) < 1) continue
    moved.push({ id, from: before.in, to: now.in, change })
  }
  moved.sort((x, y) => Math.abs(y.change) - Math.abs(x.change))

  const added = Object.keys(b).filter((id) => !(id in a))
  const removed = Object.keys(a).filter((id) => !(id in b))
  return { moved, added, removed }
}

function itemFor(prev, curr) {
  const { moved, added, removed } = diffPoints(prev, curr)
  if (!moved.length && !added.length && !removed.length) return null

  const fell = moved.filter((m) => m.change < 0)
  const rose = moved.filter((m) => m.change > 0)

  const headline = [
    fell.length ? `${fell.length} cheaper` : null,
    rose.length ? `${rose.length} dearer` : null,
    added.length ? `${added.length} new` : null,
    removed.length ? `${removed.length} gone` : null
  ].filter(Boolean).join(' · ')

  const lines = []
  lines.push(`Comparing the price file as committed on ${prev.date} and ${curr.date}.`)
  lines.push('')
  for (const m of moved.slice(0, 12)) {
    const dir = m.change < 0 ? 'down' : 'up'
    lines.push(`- ${m.id}: ${money(m.from)} -> ${money(m.to)} per 1M input tokens (${dir} ${Math.abs(m.change).toFixed(0)}%)`)
  }
  if (moved.length > 12) lines.push(`- ...and ${moved.length - 12} more`)
  if (added.length) lines.push('', `New to the feed: ${added.slice(0, 10).join(', ')}${added.length > 10 ? ', ...' : ''}`)
  if (removed.length) {
    lines.push('', `No longer listed: ${removed.slice(0, 10).join(', ')}${removed.length > 10 ? ', ...' : ''}`)
    lines.push('A model leaving the feed is why "cheapest available" is not monotone — see §7 of the paper.')
  }
  lines.push('', 'List prices only, from the LiteLLM price file. Negotiated rates, committed-use discounts and free tiers are excluded, all three favouring the buyer.')

  return {
    id: `${SITE}/feed.json#${curr.date}`,
    url: `${SITE}/paper#7-evidence-for-layer-9-prices-will-not-close-the-gap`,
    title: `Prices as of ${curr.date}: ${headline}`,
    content_text: lines.join('\n'),
    date_published: new Date(`${curr.date}T00:00:00Z`).toISOString(),
    tags: ['prices', 'open-weights'],
    _tokencalci: {
      observed: curr.date,
      comparedWith: prev.date,
      modelsTracked: Object.keys(curr.models || {}).length,
      moved: moved.length,
      cheaper: fell.length,
      dearer: rose.length,
      added: added.length,
      removed: removed.length
    }
  }
}

export async function priceFeed() {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.body

  const raw = JSON.parse(await readFile(join(__dirname, 'price-history.json'), 'utf8'))
  const series = raw.series || []

  const items = []
  for (let i = series.length - 1; i > 0 && items.length < 20; i--) {
    const item = itemFor(series[i - 1], series[i])
    if (item) items.push(item)
  }

  const body = {
    version: 'https://jsonfeed.org/version/1.1',
    title: 'tokencalci — open-model price movements',
    home_page_url: SITE,
    feed_url: `${SITE}/feed.json`,
    description:
      'Per-model API price changes for open-weight models, reconstructed from the dated ' +
      'commit history of the LiteLLM price file and refreshed on a schedule. No account, ' +
      'no tracking. The dataset and the method are open: ' + SITE + '/paper.pdf',
    language: 'en',
    authors: [{ name: 'Hariprasad Sudharshan', url: 'https://github.com/brettleehari/tokencalci' }],
    items,
    _tokencalci: {
      seriesGeneratedAt: raw.generatedAt,
      points: raw.points,
      covers: series.length ? `${series[0].date} to ${series[series.length - 1].date}` : null,
      source: raw.source,
      rebuild: 'npm run refresh:history',
      caveat:
        'The basket is fixed in model identity but not in sampling frame: provider counts ' +
        'grow over time, so part of any decline reflects cheaper listings entering rather ' +
        'than a chosen model getting cheaper. See §7 of the paper.'
    }
  }

  cache = { at: Date.now(), body }
  return body
}
