// Every source file must actually parse.
//
// This exists because of a real failure, twice in one sitting. Two edits to UI copy
// produced invalid JavaScript — a spliced string literal, then an unescaped
// apostrophe inside a single-quoted string — and `npm test` passed both times,
// because nothing in the suite compiled JSX. Only `npm run build` caught it.
//
// A contributor editing a line of copy should not have to know that the tests do not
// cover the thing they just edited. So the suite parses every source file itself, and
// a syntax error fails the tests rather than only the build.
//
// This is a syntax gate, not a linter. It asks one question: can this file be parsed?

import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, relative, extname } from 'node:path'
import { transformSync } from 'esbuild'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIRS = ['client/src', 'server', 'scripts', 'test']
const SKIP = new Set(['node_modules', 'dist'])

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (/\.(jsx?|mjs)$/.test(name)) out.push(full)
  }
  return out
}

const files = DIRS.flatMap((d) => {
  try { return walk(join(ROOT, d)) } catch { return [] }
})

describe('every source file parses', () => {
  test(`all ${files.length} files are syntactically valid`, () => {
    const broken = []
    for (const file of files) {
      const rel = relative(ROOT, file)
      try {
        transformSync(readFileSync(file, 'utf8'), {
          loader: extname(file) === '.jsx' ? 'jsx' : 'js',
          format: 'esm',
          sourcefile: rel
        })
      } catch (e) {
        const where = e.errors?.[0]?.location
        broken.push(`${rel}${where ? `:${where.line}:${where.column}` : ''} — ${e.errors?.[0]?.text ?? e.message}`)
      }
    }
    assert.deepEqual(broken, [],
      `\n${broken.length} file(s) do not parse:\n  ${broken.join('\n  ')}\n\n` +
      `This is the check that catches an unescaped apostrophe in UI copy, which the\n` +
      `rest of the suite cannot see because it never compiles JSX.\n`)
  })

  test('the files actually got scanned', () => {
    // A walk that silently finds nothing would make the test above vacuous.
    assert.ok(files.length >= 25, `expected to scan the whole tree, found only ${files.length} files`)
  })
})
