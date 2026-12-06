# Leaf · The Dataset

**Systems frame.** The dataset is the only component that compounds without anyone
working on it. **Constraint:** it must cost nothing to maintain, because anything
requiring attention eventually stops. **Objective function:** a record that is still
answerable in a year.

---

## Two series

**The price history.** 21 monthly points spanning 2025-01 to 2026-09, up to 49 models,
recovered from LiteLLM's git history and — as far as we can tell — published nowhere
else. Rebuilt rather than accumulated, so it can never be richer than what that
repository happens to hold.

**The observation log.** `data/observations/<source>/YYYY-MM.jsonl`, appended daily and
committed. This one *accumulates*, which is the point: in a year it is a first-party
series nobody can reconstruct after the fact.

## The format, and why it is shaped that way

```jsonc
// written ONLY when a value actually moved
{"k":"obs","t":"2026-11-30","id":"a100","v":{"median":0.84,"min":0.36,"max":1.94,"n":45},
 "was":{"median":0.83,"min":0.36,"max":1.94,"n":44}}

// written on EVERY run, whether anything moved or not
{"k":"digest","t":"2026-11-30","checked":6,"moved":1,"asOf":"2026-11-30","live":true}
```

**Change-only rows**, because a daily snapshot of ~400 models would be 17 MB/year of
near-identical lines. Prices move a few times a month, so this is a changelog you can
read, at roughly a megabyte a year.

**A digest every run regardless**, because without it silence is ambiguous — you
cannot tell "nothing moved" from "this job has been broken since August."

**`was` rides along**, because when a price moves the next question is always *from
what*.

## Provenance is recorded, never assumed

Three rules, each learned the hard way:

- **`live: true|false`** — a reading from the offline fallback is real, but is *not*
  evidence that upstream said so today.
- **A source reading a weekly snapshot writes nothing when it has not changed**, rather
  than logging "checked 32, moved 0" and implying a daily verification that never
  happened.
- **Absent rows mean *unchanged*, not *unknown*.** A reader treating them as gaps
  computes nonsense. Carry the last value forward.

## Nothing reads it yet

The log accumulates and no tooling analyses it. That is the gap —
[issue #30](https://github.com/brettleehari/tokencalci/issues/30) — and it is the most
interesting intermediate task in the repository, because handling those three traps
correctly *is* the work.

---

## Assumptions this leaf rests on

1. **That a sliding window is a series.** The price history is the last N monthly
   samples rebuilt from git, so the window *moves* — old points drop off the front.
   This was invisible until it silently changed the paper's deflation figures, and is
   why `server/paper-price-history.json` is now pinned separately.
2. **That a ±25% threshold filters noise rather than signal.** GPU offer counts churn
   hourly, so only a material shift is recorded. That number is a judgement, and the
   digest reports what it suppressed so the choice is auditable.
3. **That committing data to git scales.** Fine at a megabyte a year. At ten years it
   is a decision someone will revisit.
4. **That LiteLLM's history is a fair proxy for the market.** It is one aggregator's
   view, assembled for its own purposes.
