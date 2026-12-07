// The forwarding deployment, tested because a silent failure here is invisible.
//
// When the project is renamed, the old Render subdomain stops answering. Every link
// already shared breaks — including the URLs printed in a DOI'd paper, which cannot
// be edited after the fact. So the legacy hostname keeps running this same repo with
// REDIRECT_TO set, and forwards.
//
// The case worth a test is the query string. A shared estimate IS a query string
// (#43). A redirect that keeps the path and drops the query sends someone to the
// default workload instead of the one they were sent, and the page renders happily —
// a wrong answer that looks like a working link. That is strictly worse than a 404,
// and no error anywhere would reveal it.

import { test, describe, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PORT = 3800 + (process.pid % 200)
const BASE = `http://127.0.0.1:${PORT}`
const TARGET = 'plimsoll.onrender.com'

let proc

before(async () => {
  proc = spawn(process.execPath, [join(ROOT, 'server', 'index.js')], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), NODE_ENV: 'test', REDIRECT_TO: TARGET },
    stdio: ['ignore', 'pipe', 'pipe']
  })
  // Drain the pipes. An unread stdout keeps an active handle open and the test
  // runner waits on it after every assertion has passed — a hang, not a failure.
  let log = ''
  const collect = (d) => { log = (log + d.toString()).slice(-2000) }
  proc.stdout.on('data', collect)
  proc.stderr.on('data', collect)

  let exited = null
  proc.on('exit', (code) => { exited = code })
  for (let i = 0; i < 100 && exited === null; i++) {
    try {
      const r = await fetch(`${BASE}/api/health`)
      await r.text()
      if (r.ok) return
    } catch { /* not listening yet */ }
    await new Promise((r) => setTimeout(r, 100))
  }
  if (exited !== null) throw new Error(`server exited with ${exited} before listening: ${log}`)
  throw new Error(`server never answered /api/health: ${log}`)
})

// SIGKILL, not the default SIGTERM. Express holds keep-alive sockets open and
// ignores SIGTERM until they drain, so the child survives, its piped stdio stays an
// active handle in this process, and the runner hangs after every assertion has
// already passed. server.test.js learned this first.
after(() => { if (proc && !proc.killed) proc.kill('SIGKILL') })

// `redirect: 'manual'`, or fetch follows the 301 to the real internet.
//
// And the body MUST be consumed. undici holds the socket open for an unread body,
// which leaves the test runner hanging on a 301 that has nothing worth reading —
// a 120-second hang with no failure message, found the hard way.
const hit = async (path) => {
  const res = await fetch(`${BASE}${path}`, { redirect: 'manual' })
  const body = await res.text()
  return { status: res.status, location: res.headers.get('location'), body }
}

describe('the legacy hostname forwards instead of going dark', () => {
  test('the root redirects permanently, not temporarily', async () => {
    const res = await hit('/')
    assert.equal(res.status, 301, '302 would tell crawlers the move is temporary')
    assert.equal(res.location, `https://${TARGET}/`)
  })

  test('a shared estimate keeps its query string', async () => {
    // The one that matters. req.originalUrl carries the query; req.path does not.
    const q = '/?model=llama-70b&dailyRequests=200000&avgTokensIn=2000&peakiness=3'
    const res = await hit(q)
    assert.equal(res.status, 301)
    assert.equal(res.location, `https://${TARGET}${q}`)
  })

  test('API callers and the paper links are forwarded too', async () => {
    for (const p of ['/api/decide?model=llama-8b', '/api', '/paper.pdf', '/SKILL.md', '/feed.json']) {
      const res = await hit(p)
      assert.equal(res.status, 301, `${p} should forward`)
      assert.equal(res.location, `https://${TARGET}${p}`)
    }
  })

  test('/api/health is exempt, so the host stays alive to serve redirects', async () => {
    // Render health-checks this path. A legacy service that 301s its own health
    // check can be marked unhealthy and stopped — removing the redirect it exists
    // to serve. This is the assertion that keeps that from being a silent outage.
    const res = await hit('/api/health')
    assert.equal(res.status, 200)
    assert.deepEqual(JSON.parse(res.body), { ok: true })
  })

  test('REDIRECT_TO unset means no redirecting at all', async () => {
    // The real service runs the same code with the variable absent. If this ever
    // started redirecting, the site would loop on itself.
    const p2 = PORT + 1
    const child = spawn(process.execPath, [join(ROOT, 'server', 'index.js')], {
      cwd: ROOT,
      env: { ...process.env, PORT: String(p2), NODE_ENV: 'test', REDIRECT_TO: '' },
      stdio: 'ignore'
    })
    try {
      for (let i = 0; i < 100; i++) {
        try {
          const r = await fetch(`http://127.0.0.1:${p2}/api/health`)
          await r.text()
          if (r.ok) break
        } catch { /* wait */ }
        await new Promise((r) => setTimeout(r, 100))
      }
      const res = await fetch(`http://127.0.0.1:${p2}/api`, { redirect: 'manual' })
      await res.text()
      assert.equal(res.status, 200, 'the canonical service must not redirect')
    } finally {
      child.kill('SIGKILL')
    }
  })
})
