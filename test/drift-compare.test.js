// The drift comparator decides whether the paper has fallen behind the live feeds.
// If it cries wolf, the weekly issue gets ignored and the paper goes stale anyway —
// so the cases that matter most here are the ones that must NOT be reported.

import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { compare, mask, numbersIn, shapeOf } from '../scripts/drift-compare.mjs'

describe('drift comparator', () => {
  test('identical transcripts have not drifted', () => {
    const t = 'TABLE 1\n  Llama 3.3 70B   fp8   3   170GB   0.23×\n'
    assert.deepEqual(compare(t, t), [])
  })

  test('a moved number is reported with its percentage', () => {
    const a = 'TABLE 1\n  H100 at $2.40/hr\n'
    const b = 'TABLE 1\n  H100 at $2.16/hr\n'
    const [c] = compare(a, b)
    assert.equal(c.kind, 'value')
    assert.equal(c.moved[0].from, 2.40)
    assert.equal(c.moved[0].to, 2.16)
    assert.ok(Math.abs(c.worstPct - 10) < 0.5, `expected ~10%, got ${c.worstPct}`)
  })

  // The bug this file exists for. "2026-10-01" vs "2026-11-30" parsed the hyphens as
  // minus signs, so the as-of stamp appeared to move from -1 to -30 — a 2900% drift
  // reported at the top of every report, louder than any real finding. Re-pinning
  // always moves these dates, so they are never news.
  test('an as-of date moving is not drift', () => {
    const a = 'prices as of 2026-10-01 · GPU feed 2026-10-01 · snapshot 2026-10-04'
    const b = 'prices as of 2026-11-30 · GPU feed 2026-11-30 · snapshot 2026-11-29'
    assert.deepEqual(compare(a, b), [], 'date-only changes must not be reported as drift')
  })

  test('a real number moving on a line that also carries a date is still caught', () => {
    const a = 'as of 2026-10-01 — median $0.83/hr'
    const b = 'as of 2026-11-30 — median $0.95/hr'
    const [c] = compare(a, b)
    assert.ok(c, 'the price move must survive date masking')
    assert.equal(c.moved.length, 1)
    assert.equal(c.moved[0].from, 0.83)
    assert.equal(c.moved[0].to, 0.95)
  })

  test('a changed label is structural, not a percentage', () => {
    const a = '  Gemma 4 31B   int4   2   88GB'
    const b = '  Gemma 4 31B   fp8    2   88GB'
    const [c] = compare(a, b)
    assert.equal(c.kind, 'structure')
    assert.equal(c.worstPct, Infinity, 'structural changes are always material')
  })

  test('a line count change is reported so truncation cannot hide', () => {
    const changes = compare('a\nb\nc\n', 'a\nb\n')
    assert.ok(changes.some((c) => c.section === 'transcript'))
  })

  test('changes are attributed to the table they fall under', () => {
    const a = 'TABLE 4 — cross-feed disagreement\n  comparable models: 36\n'
    const b = 'TABLE 4 — cross-feed disagreement\n  comparable models: 32\n'
    const [c] = compare(a, b)
    assert.match(c.section, /TABLE 4/)
  })

  test('a value moving from zero is material rather than a division by zero', () => {
    const [c] = compare('count: 0', 'count: 7')
    assert.equal(c.moved[0].pct, Infinity)
  })

  describe('helpers', () => {
    test('mask hides ISO dates and nothing else', () => {
      assert.equal(mask('2026-10-01 costs $2.40'), '<date> costs $2.40')
      assert.equal(mask('no date here, just -5 and 3.2'), 'no date here, just -5 and 3.2')
    })

    test('numbersIn keeps genuine negatives', () => {
      assert.deepEqual(numbersIn('delta -5 and 3.2'), [-5, 3.2])
    })

    test('shapeOf ignores numbers and whitespace', () => {
      assert.equal(shapeOf('a  1   b 2.5'), shapeOf('a 9 b 0.1'))
      assert.notEqual(shapeOf('a 1 b'), shapeOf('a 1 c'))
    })
  })

  // The comparator is only useful if it agrees with the transcript the tests already
  // guard. If this fails, the two have diverged and the drift report is reading
  // something the golden test is not.
  test('the committed golden transcript compares clean against itself', () => {
    const golden = readFileSync(new URL('./golden/paper-figures.txt', import.meta.url), 'utf8')
    assert.deepEqual(compare(golden, golden), [])
  })
})
