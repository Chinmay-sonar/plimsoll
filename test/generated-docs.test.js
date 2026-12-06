// METHODOLOGY.md is generated from the live model by scripts/make-methodology.mjs.
// A generated document can rot in a way a handwritten one cannot: nobody proofreads
// it, because it is supposed to be correct by construction.
//
// It was not. For an unknown stretch the Declared Gaps section read:
//
//   - [object Object]
//   - [object Object]
//   - [object Object]
//   - [object Object]
//   - [object Object]
//
// The template interpolated the gap objects instead of their fields, so five
// disclosures rendered as nothing — in the one document whose whole purpose is to
// state what the tool does not know. An outside reviewer found it, not us.
//
// These are shallow checks on purpose. They are not trying to verify the content;
// they are trying to notice that a template silently stopped producing content.

import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => readFileSync(join(ROOT, f), 'utf8')

const GENERATED = ['METHODOLOGY.md']

describe('generated documents', () => {
  for (const file of GENERATED) {
    describe(file, () => {
      const text = read(file)

      // The specific failure that shipped.
      test('contains no stringified objects', () => {
        assert.equal(text.includes('[object Object]'), false,
          'a template interpolated an object instead of its fields')
      })

      // The general shape of the same mistake.
      test('contains no undefined, NaN or empty interpolations', () => {
        for (const bad of ['undefined', 'NaN', '${', '[object ']) {
          assert.equal(text.includes(bad), false, `found "${bad}" in ${file}`)
        }
      })

      // A section that silently empties is the other way this rots: the heading
      // survives, the content does not, and it reads as "we have no gaps".
      test('every bulleted section actually has bullets', () => {
        const lines = text.split('\n')
        const empties = []
        lines.forEach((line, i) => {
          if (!/^#{2,4} /.test(line)) return
          // Look ahead to the next heading; there must be some content between.
          const body = []
          for (let j = i + 1; j < lines.length && !/^#{2,4} /.test(lines[j]); j++) {
            body.push(lines[j])
          }
          if (body.join('').trim() === '') empties.push(line.trim())
        })
        assert.deepEqual(empties, [], 'headings with no content beneath them')
      })

      test('the declared gaps are declared', () => {
        const section = text.split('### Declared gaps')[1]
        assert.ok(section, 'the Declared gaps section is missing entirely')
        const bullets = section.split(/\n#{2,4} |\n---/)[0]
          .split('\n').filter((l) => l.trim().startsWith('- '))
        assert.ok(bullets.length >= 4, `expected several declared gaps, found ${bullets.length}`)
        // Each gap carries a name and an explanation. The explanation is the half
        // that was being discarded.
        for (const b of bullets) {
          assert.ok(b.length > 60, `gap bullet looks truncated: ${b.slice(0, 50)}`)
          assert.match(b, /\*\*.+\*\*/, `gap bullet has no named gap: ${b.slice(0, 50)}`)
        }
      })
    })
  }
})
