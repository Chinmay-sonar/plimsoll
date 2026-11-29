**Title:** Good first issue: badge every throughput figure as fitted or measured
**Labels:** good first issue, help wanted

Every throughput number in the UI is **fitted to third-party benchmarks**, not
measured. The caveats say so at the bottom of the page; the numbers themselves do
not, and people read numbers rather than caveats.

**What to do:** add a small badge beside any figure derived from throughput —
`fitted` today, `measured` once anchors from issue #1 land. `THROUGHPUT_META` in
`client/src/throughput.js` already carries `confidence`, so the badge can read it
rather than hardcode it, and will flip by itself when the grade changes.

Related: where a cost depends on a fitted input, show a range rather than a single
number. A point estimate implies a precision this model does not have.
