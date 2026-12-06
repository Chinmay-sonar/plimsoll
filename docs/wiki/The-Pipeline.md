# Leaf · The Pipeline

**Systems frame.** The pipeline is the component that decides *how often the project
learns something*. **Constraint:** free sources are unmetered, paid sources are not.
**Objective function:** maximum freshness per dollar, with zero unattended spend.

---

## The one rule: cadence follows cost

| | Free sources | Paid sources |
|---|---|---|
| **Examples** | LiteLLM prices, Vast spot offers, OpenRouter catalogue | renting GPUs to measure throughput |
| **Runs** | on a timer, as often as useful | only when a human decides to pay |
| **Trigger** | `schedule:` cron | `workflow_dispatch` with an explicit budget |
| **Cost of a wasted run** | nothing | real money, gone |

Free sources run unattended because a bad run costs a revert. **Paid sources never run
on a timer** — a cron that quietly burns money while nobody is looking is a failure
this project has already paid for.

That asymmetry is the whole design.

## What runs

```
DAILY   07:20 UTC   observe.yml        free feeds → data/observations/ (committed)
WEEKLY  Sun 06:00   refresh-data.yml   rebuild the snapshots the app serves offline
WEEKLY  Mon 08:00   paper-drift.yml    "would re-pinning move the paper?" → ONE issue
MONTHLY 1st 06:00   refresh-data.yml   the slow git-history backfill
ON DEMAND           benchmark.yml      rents a GPU. costs money. never on a timer.
```

Every scheduled workflow also accepts `workflow_dispatch`.

## The gate

`npm run observe:check` validates the whole log before anything is committed:
parseable, known kinds, real dates, right month file, chronological, at least one
digest per file. It runs in the daily job *before* the commit and in CI on every push.

Not ceremony. The next run reads the log back to decide what moved, so one corrupt
line makes a value look new forever — or worse, look unchanged when it moved.

## Automation that reviews itself

- **`paper-drift.yml`** reports what re-pinning would move and changes nothing, keeping
  one issue updated in place.
- **`dco.yml`** checks every commit carries a sign-off, exempting Dependabot because it
  cannot add a trailer on request.
- **`dependabot-auto-merge.yml`** merges patch and minor on green CI; **majors are held
  for a person**, because this repository was already caught by one that passed every
  check — Express 4→5, where the suite did not start the server and so never saw that
  Express 5 rejects the bare `*` routes the app was built on.
- **`claude-review.yml`** gives pull requests a first pass against
  [`.github/REVIEW.md`](https://github.com/brettleehari/tokencalci/blob/main/.github/REVIEW.md).
  Advice, not a gate.

---

## Assumptions this leaf rests on

1. **That free feeds stay free and stable.** LiteLLM and OpenRouter could change
   terms, shape or availability. The offline fallback exists for the outage case, not
   the discontinuation case.
2. **That a human will act on a drift issue.** The weekly job files it; nothing forces
   anyone to read it. The pins are currently over sixty days old, which is the
   assumption being tested in public.
3. **That committing straight to the default branch is acceptable for data.** The
   refresh job pushes without review, on the grounds that a stale price file is worse
   than an unreviewed one. It also means main can go red from a cron — which has
   nearly happened once.
4. **That `startup_failure` has a knowable cause.** One workflow has failed this way
   with no surfaced error, through four disproved hypotheses. Recorded as
   [issue #42](https://github.com/brettleehari/tokencalci/issues/42) rather than left
   as folklore.
