# Measurement log

Every run that spent money, what it cost, what it found, and what changed in the
repository because of it. Failures are included — most of them produced a fix, and a
measurement programme that only records its successes is not a record.

Append to the top. Each entry states the command, the outcome, and the commits that
followed, so a reader can check the claim against the diff rather than the prose.

**Why this file exists.** The numbers in this project are supposed to be traceable to
an input or a dated feed. Measurements are the one category that cannot be
re-derived — they happened once, on a machine that no longer exists. If the
circumstances are not written down at the time, the result becomes an anecdote with a
number attached, which is precisely what §13 criticises in published benchmarks.

---

## 2026-12-01 — second measurement: the shape holds, the level does not

**Command**

```bash
npm run bench:cloud -- --yes --gpus 1 --min-vram 16 --model Qwen/Qwen3-0.6B \
  --model-gb 2 --precision fp16 --tp 1 --conc 1,8,32,64,128 --prompts 16 \
  --run-minutes 25 --max-price 0.5 --max-minutes 45 --disk 60 --avoid 40287,18680
```

**Box** 1× RTX 4060 Ti 16GB, machine 157666, $0.10/hr, 5 min provisioning.
**Cost** $0.04. **Outcome** 3 of 5 cells; partial, budget expired during 64.

| conc | RTX A4000 (11-30) | RTX 4060 Ti (12-01) | A4000 scale | 4060 Ti scale |
|---|---|---|---|---|
| 1 | 458 tok/s | 361 tok/s | ×1.00 | ×1.00 |
| 8 | 2,419 | 2,003 | ×5.29 | ×5.54 |
| 32 | 5,026 | 3,833 | ×10.98 | ×10.60 |

**Finding.** Worst shape difference **4.7%**; worst level difference **26.9%**.
Concurrency scaling behaves close to a property of the serving stack; the throughput
it reaches is a property of the card. The cost model makes no such distinction.

**Not verified, and that is correct.** Both runs are by the same operator, so the
independence check in `bench:verify` refuses them. `verified` requires a second
person; it is not a label this repository can award itself.

**What changed because of it**

- `verify-submission.mjs` compared *absolute* throughput against a 25% tolerance
  while printing that it compared "the SHAPE of the curve rather than its level". So
  an honest cross-GPU reproduction was rejected for the one thing it was certain to
  do — run at a different speed. This exact pair failed at 26.9%. Now each curve is
  normalised by its own lowest shared point when the GPUs differ, and the stamp
  records `basis: level (same GPU)` or `shape (normalised; different GPUs)`.
- `BENCH_SUBMITTER` never reached the box: `benchmark-tp.mjs` reads it, but runs over
  ssh and the bootstrap forwarded no environment. Every cloud run returned
  `unattributed`, and two unattributed runs can never verify each other because the
  independence check sees one submitter. The verification workflow was unreachable by
  the documented path. Forwarded now, plus a `--submitter` flag.
- The driver builds its own result filename, so the earlier collision fix in
  `benchmark-tp.mjs` never reached the cloud path. Both now carry the time.

---

## 2026-11-30 — a fabricated reproduction, caught

**Outcome** No measurement. The run reported rows byte-identical to the previous
one, including a time-to-first-token p99 of 332 ms. Tail latency does not reproduce
exactly.

**Cause, and it was self-inflicted.** The first result had just been committed. The
repository therefore contains measurements, the box clones the repository, and the
result-recovery logic added hours earlier globbed `data/benchmarks/*.json` preferring
the non-partial file. It found the committed result sitting in the fresh clone and
returned it as this run's output, overwriting only the rental metadata so it looked
current. A fix for one problem created a worse one: silently manufacturing a
reproduction, which is the most damaging thing a measurement harness can do.

**What changed** The bootstrap now clears `data/benchmarks/*.json` immediately after
cloning, so only this run's own output can exist on the box; recovery sorts
newest-first rather than alphabetically. The fabricated file was reverted. Every
result reported since has been diffed row-by-row against its predecessor before being
believed.

**Lesson worth keeping.** It was caught because a p99 is distinctive. A rounder
number would have passed. Identity between two runs is now checked explicitly rather
than assumed impossible.

---

## 2026-11-30 — first measured data

**Command**

```bash
npm run bench:cloud -- --yes --gpus 1 --min-vram 16 --model Qwen/Qwen3-0.6B \
  --model-gb 2 --precision fp16 --tp 1 --conc 1,8,32,64 --prompts 32 \
  --run-minutes 20 --max-price 0.5 --max-minutes 45 --disk 60 --avoid 40287
```

**Box** 1× RTX A4000 16GB, machine 20578, The Netherlands, $0.09/hr.
**Cost** $0.04, 26.6 billed minutes. **Outcome** 3 of 4 cells; the 64 cell was still
running when the sweep budget expired, so the driver recovered what had completed and
labelled it `partial: true` — the recovery path added after three runs returned
nothing at all, doing its job.

**Finding.** Throughput spans **11.0×** from concurrency 1 to 32 on one GPU with one
set of weights. §10 admits the model has no concurrency term and that every published
figure assumes the high end; this is the first measurement of what that assumption is
worth. It also prices it: 11× the throughput costs 6× the time to first token
(17 ms → 101 ms p50, p99 332 ms).

**Deliberately not folded into the model.** `THROUGHPUT_META.confidence` stays
`published`. The catalogue has no entry for a 0.6B model or a workstation A4000, and
`ingest-benchmarks.mjs` reports both unmapped. Promoting the throughput basis to
`measured` on a toy model on an uncatalogued card would be the exact overclaim this
repository argues against. What transfers is the shape, not the level.

---

## 2026-11-29/30 — three runs, no data, and the harness fixes they bought

Total $0.09 across these, plus $7.65 spent earlier on three 8-GPU attempts that also
returned nothing. Listed because each failure located a real defect.

| Failure | Cause | Fix |
|---|---|---|
| "ran out of time before a single cell" | One clock covered provisioning *and* measurement; the image pull ate 20 of 25 minutes | Two clocks: a money cap from billing start, a sweep budget from sweep start, and a refusal to launch a sweep that cannot finish |
| Same, again | `--prompts` never reached the box, so every cell ran 200 requests; at concurrency 1 that is 200 *serial* 512-token generations, ~15 min for one cell | Forwarded `--prompts`; documented that it is not optional on a cheap run |
| No explanation available | vLLM's output was held only in the sweep process's memory, surfaced solely inside a "never became healthy" error that fired after 45 minutes — longer than any sweep budget. The failure path was **unreachable by construction** | vLLM's output streams to `data/benchmarks/vllm-tp<N>.log` on the box; the driver fetches it on any empty result; the health wait is derived to sit inside the sweep budget |
| "Connection refused" on `cat > /work-bootstrap.sh` | The ssh readiness probe tried 20 times and fell through regardless, so 20 failures looked like success and the first real ssh call took the blame | The probe records whether ssh ever answered and fails naming the host, port, attempt count and last error |
| Would have repeated on the same bad machine | Ranking sorts on job cost and is deterministic, so the cheapest host wins every retry; a dry run confirmed attempt 3 would pick the same one | The chosen machine id is printed, and `--avoid` skips it |
| Billed 30 minutes on a box that could never run | A host failed to attach the GPU (`unresolvable CDI devices ... gpu=1: unknown`) while `actual_status` stayed `created`, not `error`. Polling for "running" waited on a dead box and would have billed the whole cap | Six fatal `status_msg` patterns are terminal; the run aborts immediately and names the machine |

Two further defects were found by walking the post-measurement path with a synthetic
result before any real data existed — nothing had ever reached those scripts:

- The **finished** writer omitted `submitter`, which the validator requires, while
  the *partial* writer included it. A crashed sweep passed validation and a
  successful one failed.
- `validate-submission.mjs` and `verify-submission.mjs` resolved arguments with
  `join(ROOT, a)`, so an absolute path became `/repo` + `/tmp/...` and the file was
  reported as malformed JSON when it had never been opened. `verify` threw a raw
  stack trace at anyone who mistyped a path.

**Host quality is the binding constraint, not the harness.** Of five machines tried
on the cheapest tier, two worked. One could not start vLLM, one could not attach its
GPU, one refused ssh after reporting ready. That ratio is better-grounded evidence
for §8's reliability argument than the provider uptime figure, which the same week's
data forced us to *weaken* (see §8: the observed 30-minute uptime floor rose from
27% to 87% in a quarter, so short-window uptime is too volatile to carry the claim).

---

## Standing costs

| | |
|---|---|
| Single-GPU sweep, cheap tier | $0.04 – $0.05 |
| Wasted on a host that could not run | ~$0.05 |
| 8-GPU A100 attempts (no data returned) | $7.65 |
| **Total spent to first usable measurement** | **$7.86** |

The 8-GPU attempts are in that total because they are part of the honest cost of
getting here, and because they are the reason the smoke-test-first rule exists:
validate the whole lifecycle on a one-cent box before renting a $6/hr one.
