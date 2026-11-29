// Four named economics cases, pinned.
//
// The golden transcript covers the paper's tables; these cover the four shapes a
// user actually arrives with, so a regression in one is not hidden by the others:
// a model that fits one card, a model that does not, a fleet that is mostly idle,
// and a fleet that is mostly busy.
//
// The assertions are on RELATIONSHIPS, not on dollar figures. Prices move whenever
// the feeds are re-pinned, and a test that fails on a price change teaches people to
// ignore it. The relationships below should hold at any price.

import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import { pricedGpus, pricedModels } from '../client/src/hwdata.js'
import { modelEconomics, decomposeCost } from '../client/src/hwcalc.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const J = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'))
const gpu = pricedGpus(J('server/paper-gpu-prices.json')).find((g) => g.id === 'h100')
const models = pricedModels(J('server/paper-prices.json'))

const BASE = {
  mode: 'own', amortMonths: 36, kwhCost: 0.12, pue: 1.3, overheadPct: 15,
  personnelMonthly: 3000, spacePerKwMonth: 150, haFactor: 1,
  peakTokPerMin: 1e6, outputShare: 0.2, ctxTokens: 2000, concurrency: 100,
  prefixReuse: 0.2, dutyPct: 33.3
}
const run = (id, over = {}) => {
  const m = models.find((x) => x.id === id)
  assert.ok(m, `catalogue model "${id}" is missing — update this test if it was renamed`)
  const e = modelEconomics(m, gpu, over.precision ?? 'fp8', { ...BASE, ...over })
  return { model: m, e, d: decomposeCost(e) }
}

describe('golden case: a model that fits one GPU', () => {
  const { e, d } = run('qwen3-30b-a3b')
  test('needs a single card per replica', () => {
    assert.equal(e.gpusPerReplica ?? e.numGpus, 1, 'Qwen3 30B-A3B at fp8 should fit one H100')
  })
  test('bare compute is far below the API price', () => {
    assert.ok(d.floor.per1M < d.neocloudPer1M, 'the silicon should be cheaper than renting')
    assert.ok(d.floor.per1M < d.neocloudPer1M * 0.5, 'and by a wide margin for a single-card model')
  })
  test('loaded cost still exceeds the floor', () => {
    assert.ok(d.selfHostPer1M > d.floor.per1M, 'people, overhead and idle time are not free')
  })
})

describe('golden case: a model that needs several GPUs', () => {
  const single = run('qwen3-30b-a3b')
  const multi = run('llama-70b')
  test('needs more than one card per replica', () => {
    assert.ok((multi.e.numGpus ?? 0) > 1, 'Llama 3.3 70B at fp8 should not fit one H100')
  })
  test('costs more per token than the single-card model on the same hardware', () => {
    assert.ok(multi.d.selfHostPer1M > single.d.selfHostPer1M,
      'fitting across cards multiplies the hardware bill without multiplying throughput (§6)')
  })
})

describe('golden case: a mostly idle fleet', () => {
  const quiet = run('llama-70b', { dutyPct: 10 })
  const busy = run('llama-70b', { dutyPct: 100 })
  test('idle capacity raises unit cost', () => {
    assert.ok(quiet.d.selfHostPer1M > busy.d.selfHostPer1M * 2,
      'at a tenth of the duty cycle the same fleet should cost far more per token — this is layer 7')
  })
  test('the floor is unchanged by duty cycle', () => {
    // The floor is defined at full utilisation, so it must not move with duty.
    assert.ok(Math.abs(quiet.d.floor.per1M - busy.d.floor.per1M) < 1e-9,
      'the bare-compute floor is a property of the hardware, not of how busy you keep it')
  })
})

describe('golden case: a fully utilised fleet', () => {
  const busy = run('llama-70b', { dutyPct: 100 })
  test('loaded cost converges toward, but never reaches, the floor', () => {
    assert.ok(busy.d.selfHostPer1M > busy.d.floor.per1M,
      'even at 100% duty there are still people and overhead')
    assert.ok(busy.d.selfHostPer1M < busy.d.floor.per1M * 50, 'but the gap should be finite')
  })
  test('every step in the decomposition only adds', () => {
    const v = busy.d.steps.map((s) => s.value)
    for (let i = 1; i < v.length; i++) {
      assert.ok(v[i] >= v[i - 1] - 1e-9, `step "${busy.d.steps[i].id}" reduced the running total`)
    }
  })
})
