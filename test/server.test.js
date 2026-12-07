// HTTP route tests.
//
// These exist because of a near miss. Dependabot proposed Express 4 -> 5 with every
// check green, and the suite at the time did not start the server even once. Express
// 5 moves to path-to-regexp v8, where a bare `*` is no longer a valid path: both
// `app.all('/api/*')` and the `app.get('*')` SPA fallback throw at startup. The
// upgrade would have passed CI and taken the site down on deploy.
//
// So the first assertion here is the one that matters: the server starts at all.
// Everything after it is the contract the frontend and the paper's links depend on.

import { test, describe, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
// PORT RANGES MUST NOT OVERLAP ACROSS TEST FILES. node --test runs files in
// parallel, so two files that pick the same port talk to each other's server. This
// already happened: a no-build server on PORT+120 landed inside
// legacy-redirect.test.js's range and got a 301 from the forwarder instead of its
// own 200. The allocation, so the next file added here has somewhere to go:
//   3400-3799  this file's main server
//   3800-3999  legacy-redirect.test.js
//   4100-4299  this file's no-build server
const PORT = 3400 + (process.pid % 400)   // avoid collisions with a dev server
const NO_BUILD_PORT = 4100 + (process.pid % 200)
const BASE = `http://127.0.0.1:${PORT}`
const hasDist = existsSync(join(ROOT, 'dist', 'index.html'))

let proc
let startupLog = ''

before(async () => {
  proc = spawn(process.execPath, [join(ROOT, 'server', 'index.js')], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), NODE_ENV: 'test' },
    stdio: ['ignore', 'pipe', 'pipe']
  })
  const collect = (d) => { startupLog = (startupLog + d.toString()).slice(-4000) }
  proc.stdout.on('data', collect)
  proc.stderr.on('data', collect)

  // If the route table is invalid the process exits before it ever listens, so
  // watch for that rather than waiting out the whole timeout.
  let exited = null
  proc.on('exit', (code) => { exited = code })

  let lastErr = 'none recorded'
  const deadline = Date.now() + 30000
  while (Date.now() < deadline) {
    if (exited !== null) {
      throw new Error(`server exited with code ${exited} before listening.\n\n${startupLog}`)
    }
    try {
      const res = await fetch(`${BASE}/api/health`)
      if (res.ok) return
      lastErr = `HTTP ${res.status}`
    } catch (e) {
      // Kept, because the one time this hook failed in CI the message said only
      // "did not start" while the log showed the server HAD printed `listening`.
      // Without the fetch error there was nothing left to diagnose.
      lastErr = `${e.name}: ${e.message}${e.cause ? ` (${e.cause.code || e.cause.message})` : ''}`
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`server did not answer /api/health on :${PORT} within 30s.\nlast fetch error: ${lastErr}\n\n${startupLog}`)
})

after(() => {
  if (proc && !proc.killed) proc.kill('SIGKILL')
})

describe('the server starts and routes resolve', () => {
  test('health check answers', async () => {
    const res = await fetch(`${BASE}/api/health`)
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { ok: true })
  })

  test('the API index lists its routes', async () => {
    const res = await fetch(`${BASE}/api`)
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('content-type')?.includes('application/json'), true)
  })

  test('API responses carry the CORS header', async () => {
    const res = await fetch(`${BASE}/api/health`)
    assert.equal(res.headers.get('access-control-allow-origin'), '*')
  })

  test('this server does not redirect, because REDIRECT_TO is unset', async () => {
    // The canonical deployment and the legacy forwarder run the SAME code; the only
    // difference is one environment variable (see legacy-redirect.test.js). If that
    // gate ever inverted, the live site would forward to itself. Asserted here
    // rather than by booting a fourth server, because this server is already the
    // REDIRECT_TO-unset case and spawning more of them is what made CI flake.
    const res = await fetch(`${BASE}/api`, { redirect: 'manual' })
    await res.text()
    assert.equal(res.status, 200)
  })
})

describe('wildcard routes — the Express 5 breakage', () => {
  // Both of these are bare `*` patterns in Express 4 and must be named captures in
  // Express 5. If either regresses, the process will not have started at all and
  // `before` has already failed loudly.
  test('an unknown /api path returns a JSON 404, not the SPA shell', async () => {
    const res = await fetch(`${BASE}/api/definitely-not-a-route`)
    assert.equal(res.status, 404)
    assert.equal(res.headers.get('content-type')?.includes('application/json'), true)
    const body = await res.json()
    assert.ok(body.error || body.message, 'a 404 from the API should say something')
  })

  test('an unknown non-API path falls through to the SPA', { skip: !hasDist && 'dist not built' }, async () => {
    const res = await fetch(`${BASE}/some/deep/client/route`)
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('content-type')?.includes('text/html'), true)
  })

  test('the root serves the app', { skip: !hasDist && 'dist not built' }, async () => {
    const res = await fetch(`${BASE}/`)
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('content-type')?.includes('text/html'), true)
  })
})

// A missing frontend build must be loud, because the implicit version was a silent
// outage: a deploy ran without `npm run build`, sendFile failed into Express's
// default handler, and the site served `404 Not Found` with an `<title>Error</title>`
// body while every API route answered 200. Health checks green, nothing red, no
// failed build. The only way to find it was requesting / by hand.
describe('a deployment with no frontend build says so', () => {
  test('/ returns 503 naming the cause, and the API still works', async () => {
    const p2 = NO_BUILD_PORT
    // An empty directory via DIST_DIR, rather than moving the real dist/ aside.
    // That earlier approach raced other test files and failed in the Docker build
    // with EXDEV, because /app/dist is on a different layer and rename cannot
    // cross devices. This mutates nothing anybody else reads.
    const empty = mkdtempSync(join(tmpdir(), 'plimsoll-nodist-'))
    let child
    try {
      child = spawn(process.execPath, [join(ROOT, 'server', 'index.js')], {
        cwd: ROOT,
        env: { ...process.env, PORT: String(p2), NODE_ENV: 'test', DIST_DIR: empty },
        stdio: 'ignore'
      })
      for (let i = 0; i < 100; i++) {
        try {
          const r = await fetch(`http://127.0.0.1:${p2}/api/health`)
          await r.text()
          if (r.ok) break
        } catch { /* wait */ }
        await new Promise((r) => setTimeout(r, 100))
      }
      const page = await fetch(`http://127.0.0.1:${p2}/`)
      const body = await page.text()
      assert.equal(page.status, 503, 'a missing build must not look like a 404')
      assert.match(body, /dist\/index\.html is missing/)
      assert.match(body, /npm run build/, 'the message must name the fix')

      const api = await fetch(`http://127.0.0.1:${p2}/api/health`)
      assert.equal(api.status, 200, 'the API does not depend on the build')
      await api.text()
    } finally {
      child?.kill('SIGKILL')
      rmSync(empty, { recursive: true, force: true })
    }
  })
})

describe('the documents the paper links to', () => {
  test('/paper.md serves markdown', async () => {
    const res = await fetch(`${BASE}/paper.md`)
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('content-type')?.includes('text/markdown'), true)
    const body = await res.text()
    assert.match(body, /^# From Free Weights to Reliable Tokens/, 'should be the paper itself')
  })

  test('/paper.pdf serves a PDF inline', async () => {
    const res = await fetch(`${BASE}/paper.pdf`)
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('content-type')?.includes('application/pdf'), true)
    assert.match(res.headers.get('content-disposition') ?? '', /inline/)
    const head = Buffer.from(await res.arrayBuffer()).subarray(0, 5).toString()
    assert.equal(head, '%PDF-', 'should begin with the PDF magic bytes')
  })

  test('/canvas.md and /SKILL.md resolve', async () => {
    for (const path of ['/canvas.md', '/SKILL.md']) {
      const res = await fetch(BASE + path)
      assert.equal(res.status, 200, `${path} should resolve`)
    }
  })
})

describe('data endpoints', () => {
  // These read committed snapshots, falling back when a live feed is unreachable,
  // so they must answer on a machine with no network.
  test('/api/sources describes every data layer', async () => {
    const res = await fetch(`${BASE}/api/sources`)
    assert.equal(res.status, 200)
    const body = await res.json()
    const layers = body.layers ?? body.sources ?? []
    assert.ok(layers.length >= 10, 'expected the full provenance table')
  })

  test('/api/models returns the catalogue', async () => {
    const res = await fetch(`${BASE}/api/models`)
    assert.equal(res.status, 200)
    const body = await res.json()
    const list = Array.isArray(body) ? body : (body.models ?? [])
    assert.ok(list.length >= 20, 'expected a populated catalogue')
  })

  test('/api/prices always carries an as-of date', async () => {
    const res = await fetch(`${BASE}/api/prices`)
    assert.equal(res.status, 200)
    const body = await res.json()
    // Live or fallback, the contract is that a price never appears undated.
    assert.match(body.asOf ?? '', /^\d{4}-\d{2}-\d{2}$/, 'prices must be dated')
    assert.ok(typeof body.live === 'boolean', 'the response must say whether it is live')
  })
})

// Every case below was found by walking the API as a machine consumer would —
// no human reading the docs, only the JSON. All of them returned HTTP 200 with a
// fluent, confidently wrong answer, which is the one failure mode a caller cannot
// detect. The status code is as much the contract as the body.
describe('/api/decide refuses inputs it does not understand', () => {
  const decide = (qs) => fetch(`${BASE}/api/decide?${qs}`)

  test('a misspelled workload param is rejected, not silently defaulted', async () => {
    // `requests=200000` used to return the 100k tok/min default's answer — 43.2M
    // tokens/day instead of 500M, a 21x error, under HTTP 200.
    const res = await decide('requests=200000')
    assert.equal(res.status, 400)
    const body = await res.json()
    assert.match(body.error, /unknown query parameter 'requests'/)
    assert.match(body.hint, /dailyRequests/, 'should name the param the caller meant')
    assert.ok(body.acceptedParams.includes('dailyRequests'))
  })

  test('a non-numeric number does not become Infinity in the prose', async () => {
    // Previously: "cost ~Infinity× the neocloud bill at NaN% duty", verdict
    // "neocloud", HTTP 200, no error key.
    const res = await decide('model=llama-70b&dutyPct=banana')
    assert.equal(res.status, 400)
    const body = await res.json()
    assert.match(body.error, /'dutyPct' must be a finite number/)
    assert.equal(body.recommendation, undefined)
  })

  test('a non-numeric peakiness alongside a valid dailyRequests is rejected', async () => {
    // This one only reproduced with dailyRequests present: deriveWorkload divided
    // by NaN, giving mult Infinity, gpus null, duty NaN%.
    const res = await decide('dailyRequests=200000&peakiness=steady')
    assert.equal(res.status, 400)
    assert.match((await res.json()).error, /'peakiness' must be a finite number/)
  })

  test('negative volume does not produce negative money', async () => {
    const res = await decide('model=llama-70b&dutyPct=-50')
    assert.equal(res.status, 400)
    assert.match((await res.json()).error, /out of range/)
  })

  test('a duty cycle above 100% is rejected rather than served on the same fleet', async () => {
    // dutyPct=100000 kept the fleet at 3 GPUs and served 4.3e12 tokens/month on
    // them, flipping the verdict to self-host on impossible throughput.
    const res = await decide('model=llama-70b&dutyPct=100000')
    assert.equal(res.status, 400)
  })

  test('an unknown mode is rejected like an unknown gpu already was', async () => {
    const res = await decide('model=llama-70b&mode=borrow')
    assert.equal(res.status, 400)
    assert.deepEqual((await res.json()).accepts, ['rent', 'own', 'auto'])
  })

  test('an unknown model errors with 400, not 200', async () => {
    const res = await decide('model=totally-fake-model-9000')
    assert.equal(res.status, 400)
    const body = await res.json()
    assert.ok(body.availableModels.length > 20, 'the body should still enumerate the valid set')
    assert.equal(body.status, undefined, 'status belongs in the header, not the payload')
  })

  test('a valid request still answers 200 with a verdict', async () => {
    const res = await decide('model=llama-70b&dailyRequests=200000&avgTokensIn=2000&avgTokensOut=500')
    assert.equal(res.status, 200)
    const body = await res.json()
    assert.match(body.verdict, /^(self-host|neocloud|self-host-required)$/)
    assert.doesNotMatch(body.recommendation, /NaN|Infinity/)
  })

  test('break-even duty is readable against the duty input without a unit trap', async () => {
    const res = await decide('model=llama-8b&dutyPct=51&peakTokPerMin=50000000')
    assert.equal(res.status, 200)
    const { workload, selfHost } = await res.json()
    if (selfHost.breakEvenDutyPct != null) {
      // The whole point: `dutyPct > breakEvenDutyPct` must agree with the verdict.
      // breakEvenDuty 0.51 sitting beside dutyPct 51 did not.
      assert.ok(selfHost.breakEvenDutyPct > 1, 'breakEvenDutyPct must be on the 0-100 scale')
      assert.equal(round2(selfHost.breakEvenDutyPct / 100), round2(selfHost.breakEvenDuty))
      assert.ok(typeof workload.dutyPct === 'number')
    }
  })
})

const round2 = (n) => Math.round(n * 100) / 100

describe('/api/compare says how much of the catalogue it showed', () => {
  test('a truncated comparison is labelled as truncated and carries its caveats', async () => {
    const res = await fetch(`${BASE}/api/compare?limit=3`)
    assert.equal(res.status, 200)
    const body = await res.json()
    assert.equal(body.count, 3)
    assert.ok(body.catalogTotal > 3)
    assert.equal(body.truncated, true)
    // PRD acceptance criterion 6: no throughput number without its caveat. This
    // endpoint emitted selfHostPer1MUSD and breakEvenTokensPerDay with none.
    assert.ok(body.caveats.some((c) => /throughput/i.test(c)), 'throughput figures need their grade')
    assert.ok(body.caveats.some((c) => /\b3 of \d+\b/.test(c)), 'truncation belongs in the caveats too')
  })

  test('an out-of-range limit is rejected rather than clamped in silence', async () => {
    assert.equal((await fetch(`${BASE}/api/compare?limit=-5`)).status, 400)
    assert.equal((await fetch(`${BASE}/api/compare?limit=9999`)).status, 400)
  })

  test('model is not an accepted param here, because it is set per row', async () => {
    const res = await fetch(`${BASE}/api/compare?model=llama-70b`)
    assert.equal(res.status, 400)
    assert.match((await res.json()).error, /unknown query parameter 'model'/)
  })
})
