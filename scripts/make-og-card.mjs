// Renders the social card at client/public/og.png.
//
// Shared links previewed as bare URLs — no title, no image — which made the
// shareable-estimate work in #43 and #44 mostly invisible. Issue #48.
//
// The card leads with a FINDING rather than a product name, because that is what
// earns a click: "the same weights, served between 12 and 619 tokens/sec" is a
// result, and "a calculator for LLM costs" is furniture.
//
// Chrome rather than an image library, because the project already drives headless
// Chrome for the paper PDF and adding a raster dependency to render six lines of
// text would be silly.
//
//   node scripts/make-og-card.mjs
//
// Re-run only when the wording or the numbers change. The output is committed —
// a crawler fetching a link preview must not wait on generation.

import { execFileSync } from 'node:child_process'
import { writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'client', 'public', 'og.png')

const CHROME = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  'google-chrome',
  'chromium'
].filter(Boolean).find((c) => c.startsWith('/') ? existsSync(c) : true)

if (!CHROME) {
  console.error('No Chrome found. Set CHROME=/path/to/chrome.')
  process.exit(1)
}

// 1200x630 is the size Open Graph consumers crop to. Anything else gets letterboxed
// or cut, and LinkedIn in particular is unforgiving about it.
const W = 1200
const H = 630

const card = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;680&display=swap');
  * { margin:0; padding:0; box-sizing:border-box }
  html,body { width:${W}px; height:${H}px; overflow:hidden }
  body {
    background:#16180f;
    color:#f2f0e6;
    font-family:Inter,ui-sans-serif,-apple-system,system-ui,sans-serif;
    padding:64px 72px;
    display:flex; flex-direction:column; justify-content:space-between;
    position:relative;
  }
  /* A faint rule standing in for the spread the card is about: same weights, wildly
     different throughput. Decoration that means something. */
  .bars { position:absolute; inset:0 0 auto 0; height:6px; display:flex; }
  .bars i { display:block; height:100%; }
  .kicker { font-size:19px; font-weight:500; letter-spacing:.14em; text-transform:uppercase; color:#a8c08a; }
  h1 { font-size:66px; line-height:1.03; font-weight:680; letter-spacing:-.028em; margin-top:22px; max-width:19ch; }
  h1 em { font-style:normal; color:#b9d194; }
  .finding { font-size:26px; line-height:1.45; color:#cfcdc0; margin-top:26px; max-width:40ch; }
  .finding b { color:#f2f0e6; font-weight:600; }
  /* Three facts in the space the finding leaves. Sparse on purpose — these cards are
     read at thumbnail size more often than full size. */
  .facts { display:flex; gap:56px; margin-top:38px; }
  .facts div span { display:block; font-size:15px; letter-spacing:.07em; text-transform:uppercase; color:#8f8d81; margin-top:5px; }
  .facts div b { font-size:33px; font-weight:680; letter-spacing:-.02em; color:#b9d194; }
  footer { display:flex; align-items:baseline; justify-content:space-between; font-size:19px; color:#8f8d81; }
  footer b { color:#f2f0e6; font-weight:600; font-size:21px; }
</style></head><body>
  <div class="bars">
    <i style="width:3%;background:#4a5a35"></i><i style="width:7%;background:#5d7142"></i>
    <i style="width:11%;background:#6f8750"></i><i style="width:16%;background:#7b9459"></i>
    <i style="width:22%;background:#86a062"></i><i style="width:41%;background:#b9d194"></i>
  </div>

  <div>
    <div class="kicker">Open weights are not open inference</div>
    <h1>What does it <em>actually</em> cost to serve an open model?</h1>
    <p class="finding">The same weights are served between <b>12 and 619 tokens/sec</b>
      across 22 providers. A <b>52&times;</b> spread. The deployment is the product,
      not the checkpoint.</p>
    <div class="facts">
      <div><b>10</b><span>layers priced</span></div>
      <div><b>55</b><span>open models</span></div>
      <div><b>every</b><span>input graded</span></div>
    </div>
  </div>

  <footer>
    <span><b>tokencalci</b> &nbsp;&middot;&nbsp; self-host vs neocloud, with every number graded</span>
    <span>tokencalci.onrender.com</span>
  </footer>
</body></html>`

const tmp = join(ROOT, '.og-card.html')
writeFileSync(tmp, card)
mkdirSync(dirname(OUT), { recursive: true })

try {
  execFileSync(CHROME, [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${W},${H}`,
    `--screenshot=${OUT}`,
    // Fonts come from Google Fonts, so give the network a moment or the card
    // renders in a system fallback and looks like a different project.
    '--virtual-time-budget=4000',
    `file://${tmp}`
  ], { stdio: 'ignore', timeout: 60000 })
} finally {
  try { execFileSync('rm', ['-f', tmp]) } catch { /* best effort */ }
}

if (!existsSync(OUT)) {
  console.error('Chrome produced no file.')
  process.exit(1)
}
const kb = Math.round(statSync(OUT).size / 1024)
console.log(`client/public/og.png — ${W}x${H}, ${kb}KB`)
if (kb > 400) console.error(`warning: ${kb}KB is large for a preview image; crawlers time out.`)
