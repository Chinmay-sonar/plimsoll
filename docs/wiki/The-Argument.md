# Leaf · The Argument

**Systems frame.** The paper is the spine, not a leaf — but it has a leaf's lifecycle,
and conflating the two is how a published argument quietly becomes wrong. This page
covers how the argument changes and what it costs to change it.

**Constraint:** the paper carries a DOI, so it must stay retrievable exactly as cited.
**Objective function:** the shortest path from new evidence to a corrected claim,
without breaking anyone's citation.

---

## The paper pins its feeds, on purpose

Its tables are computed from pinned snapshots (`server/paper-*.json`), not live data.
A reader who checks out the tagged version gets the numbers the PDF prints. That
reproducibility is the point.

The cost is that pins go stale silently. So:

```bash
npm run paper:drift
```

regenerates every published figure against live feeds and reports what re-pinning
today would move. **It changes nothing.** A weekly job keeps *one* issue updated in
place — a job that opens a fresh issue every Monday teaches everyone to ignore it.

## Moving the paper is a ritual, not an edit

```bash
npm run refresh:paper     # re-pin the feeds
npm run paper:figures     # regenerate every table
npm test                  # FAILS — and names every figure that moved
npm run test:update       # accept them
npm run paper:charts      # figures regenerate from the paper's own tables
```

**The failing test is the feature.** The golden transcript diff is the checklist of
numbers the prose may describe *in words* — "roughly double", "under a dollar", "three
GPUs" — and those sentences are what actually goes stale.

## Claims are withdrawn in public

Three times now, the paper has been corrected against itself. Each is recorded rather
than quietly edited:

- **§13 reported throughput disclosure at 0%** and read it as a market-transparency
  finding. That reading was withdrawn — the snapshot was an unauthenticated pull, so
  the zeroes measured our own access. Re-measured with a key: **94%**. The corrected
  finding is sharper than the withdrawn one: performance *is* visible, but no provider
  self-reports it, and the same weights are served between **12 and 619 tokens/sec
  across 22 providers.** A 52× spread cannot be a property of the weights.
- **§8's uptime-variance evidence weakened.** The observed 30-minute floor rose from
  27% to 87% in a quarter, so short-window uptime is too volatile to carry the
  argument. The durable form rests on hardware failure rates instead.
- **§10's self-cancelling claim about the decode rate** was withdrawn outright. See
  [A-1](The-Assumption-Register).

A document that corrects itself in public is more trustworthy than one that never
appears to need it.

## Versioning is a living record

Zenodo mints a **concept DOI** that always resolves to the newest version, plus a
frozen DOI per version. `CITATION.cff` points at the concept DOI, which is what makes
this a living paper rather than a fixed artefact.

A published version is **never edited in place** — someone may have cited it. New
version, always. The full ritual is in
[`docs/releasing.md`](https://github.com/brettleehari/tokencalci/blob/main/docs/releasing.md).

---

## Assumptions this leaf rests on

1. **That reproducibility is worth staleness.** Pinning means the paper's numbers are
   checkable and out of date. The alternative — live figures — would make the PDF
   unverifiable. This is a choice, and the drift job exists because it has a cost.
2. **That the golden transcript catches prose drift.** It catches *numbers*. A
   sentence describing a number in words can still rot, and only a human reading the
   diff catches that.
3. **That withdrawing claims in public builds credibility rather than eroding it.**
   Untested. It is the bet the whole posture rests on.
