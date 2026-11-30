// Compare two renderings of the paper's figures and say what moved, by how much.
//
// Split out of paper-drift.mjs so it can be tested without fetching live feeds.
// It is pure: two strings in, a list of changes out.

// ISO dates must be masked before any number extraction. Left alone, the hyphens in
// "2026-10-01" read as minus signs, so the first version of this reported the as-of
// stamp moving from -1 to -30 as a 2900% drift — the loudest line in the report was
// an artefact. Every as-of date is expected to move on a re-pin anyway.
export const mask = (line) => line.replace(/\d{4}-\d{2}-\d{2}/g, '<date>')

// Pull every number out of a line.
export const numbersIn = (line) => (mask(line).match(/-?\d+(?:\.\d+)?/g) || []).map(Number)

// A line is comparable if it has the same shape with the numbers removed. That is a
// crude key, and deliberately so: anything cleverer would need the generator to emit
// structured output, and then this tool would only check what the generator chose to
// expose rather than the transcript a reader actually sees.
export const shapeOf = (line) => mask(line).replace(/-?\d+(?:\.\d+)?/g, '#').replace(/\s+/g, ' ').trim()

export function compare(goldenText, liveText) {
  const g = goldenText.split('\n')
  const l = liveText.split('\n')
  const changes = []

  // Walk both in order, pairing lines that share a shape. Section headings carry
  // through so a change can be reported against the part of the paper it affects.
  let section = ''
  for (let i = 0; i < Math.min(g.length, l.length); i++) {
    const gl = g[i], ll = l[i]
    if (/^(TABLE|[A-Z][A-Z ]{4,})/.test(gl.trim())) section = gl.trim().slice(0, 60)
    if (gl === ll) continue
    if (shapeOf(gl) !== shapeOf(ll)) {
      changes.push({ section, kind: 'structure', golden: gl.trim(), live: ll.trim(), worstPct: Infinity })
      continue
    }
    const gn = numbersIn(gl), ln = numbersIn(ll)
    let worst = 0
    const moved = []
    for (let k = 0; k < gn.length; k++) {
      if (gn[k] === ln[k]) continue
      const base = Math.abs(gn[k])
      const pct = base === 0 ? Infinity : Math.abs((ln[k] - gn[k]) / base) * 100
      worst = Math.max(worst, pct)
      moved.push({ from: gn[k], to: ln[k], pct })
    }
    if (moved.length) changes.push({ section, kind: 'value', golden: gl.trim(), live: ll.trim(), moved, worstPct: worst })
  }
  if (g.length !== l.length) {
    changes.push({ section: 'transcript', kind: 'structure', golden: `${g.length} lines`, live: `${l.length} lines`, worstPct: Infinity })
  }
  return changes
}
