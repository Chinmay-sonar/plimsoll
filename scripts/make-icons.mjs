// Renders the favicon and touch-icon PNGs from client/public/mark.svg.
//
//   node scripts/make-icons.mjs
//
// The SVG is the source of truth and is what modern browsers load; these PNGs exist
// for the places that still cannot take one — Safari's touch icon, and any crawler
// or feed reader that wants a raster.
//
// Chrome rather than an image library, because this repository already drives
// headless Chrome for the paper PDF and the OG card, and adding a raster dependency
// to resize one 20-line SVG would be silly.
//
// RENDERED THROUGH AN HTML WRAPPER, not by pointing Chrome at the SVG. A screenshot
// of an SVG renders it at its intrinsic 64x64 in the corner of whatever window size
// you asked for, leaving the rest transparent — which looks like it worked and
// produces a mostly-empty file. The wrapper forces it to fill.
//
// Re-run when mark.svg changes. The output is committed: a browser asking for a
// favicon must not wait on generation.

import { execFileSync } from 'node:child_process'
import { writeFileSync, existsSync, rmSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC = join(ROOT, 'client', 'public')

const CHROME = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  'google-chrome',
  'chromium'
].filter(Boolean).find((c) => (c.startsWith('/') ? existsSync(c) : true))

if (!CHROME) {
  console.error('No Chrome found. Set CHROME=/path/to/chrome.')
  process.exit(1)
}

// 180 is Safari's touch icon; 192 and 512 are the two sizes a web app manifest
// asks for; 32 is the classic favicon fallback.
const SIZES = [
  ['apple-touch-icon.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['favicon-32.png', 32]
]

const tmp = join(PUBLIC, '_icon-render.html')
let made = 0

try {
  for (const [name, size] of SIZES) {
    writeFileSync(tmp, `<!doctype html><html><head><style>
      html,body{margin:0;padding:0;width:${size}px;height:${size}px;overflow:hidden}
      img{display:block;width:${size}px;height:${size}px}
    </style></head><body><img src="mark.svg"></body></html>`)

    const out = join(PUBLIC, name)
    execFileSync(CHROME, [
      '--headless', '--disable-gpu', '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--window-size=${size},${size}`,
      `--screenshot=${out}`,
      `file://${tmp}`
    ], { stdio: 'ignore', timeout: 60000 })

    if (!existsSync(out)) {
      console.error(`Chrome produced no file for ${name}`)
      process.exit(1)
    }
    console.log(`${name.padEnd(22)} ${size}x${size}  ${Math.round(statSync(out).size / 1024 * 10) / 10}KB`)
    made++
  }
} finally {
  rmSync(tmp, { force: true })
}

console.log(`\n${made} icons written to client/public/`)
