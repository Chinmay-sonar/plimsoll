# Leaf · The Measurement Programme

**Systems frame.** This is the only component that spends money, and the only one
producing evidence nobody else publishes. **Constraint:** a maintainer's own budget.
**Objective function:** evidence per dollar — which in practice means *failures must
be cheap and informative.*

---

## What exists

Two single-GPU sweeps, **$0.04 each**. Qwen3-0.6B at fp16, 512 in / 512 out,
vLLM 0.34.0:

| concurrency | RTX A4000 | RTX 4060 Ti | A4000 scale | 4060 Ti scale |
|---|---|---|---|---|
| 1 | 458 tok/s | 361 tok/s | ×1.00 | ×1.00 |
| 8 | 2,419 | 2,003 | ×5.29 | ×5.54 |
| 32 | 5,026 | 3,833 | ×10.98 | ×10.60 |

**Worst shape difference 4.7%. Worst level difference 26.9%.** Concurrency scaling
behaves close to a property of the serving stack; the throughput it reaches is a
property of the card. The cost model distinguishes neither.

The span has a price: **11× the throughput costs roughly 6× the time to first token**,
p99 reaching 332 ms.

## Neither is `verified`, and that is the mechanism working

`bench:verify` refuses them, because both are by one operator. Verification requires
a **second person** getting the same answer on hardware they rented themselves. That
is the only verification this project claims, and it is why `verified` is false by
default.

**Reproducing one costs about five cents.** It is the single highest-value
contribution available. [Issue #6](https://github.com/brettleehari/tokencalci/issues/6).

## The real cost of getting here

| | |
|---|---|
| 3 × 8-GPU A100 attempts, no data returned | $7.65 |
| 5 × single-GPU attempts, 2 produced measurements | $0.21 |
| **Total to first usable measurement** | **$7.86** |

Nine harness defects, each located by spending money. Every run — including the
failures, which are most of them — is in
[`docs/measurement-log.md`](https://github.com/brettleehari/tokencalci/blob/main/docs/measurement-log.md)
with its cost and what it changed.

**Host quality is the binding constraint, not the harness.** Of five machines rented
on the cheapest tier, **two worked**: one could not start vLLM, one could not attach
its GPU at all, one refused ssh after reporting ready. That ratio is better-grounded
evidence for §8's reliability argument than any provider's uptime dashboard.

## The worst bug, recorded in full

Committing a measurement meant the repository contained one. The rented box clones the
repository. And the result-recovery logic globbed `data/benchmarks/*.json` and returned
that **committed historical file as a fresh measurement**, with only the rental
metadata rewritten.

It was caught because a p99 latency cannot reproduce exactly. **A rounder number would
have passed.**

Fabricated agreement is the gravest failure mode a measurement programme has, and the
fix — clearing the directory on the box after cloning, and sorting newest-first — is
less important than the habit it forced: every result is now diffed row-by-row against
its predecessor before it is believed.

---

## Assumptions this leaf rests on

1. **That a cheap smoke test predicts an expensive run.** Mostly true, and it is why a
   one-cent validation now precedes anything larger. It did not catch the
   serial-cell problem, because that only bites at low concurrency with many prompts.
2. **That a community marketplace is representative.** Spot rental without service
   guarantees is the cheapest tier, so every self-host figure is a lower bound.
   Contracted neocloud rates are not openly published.
3. **That the shape transfers and the level does not.** Supported by exactly two
   cards. It is the basis for treating these runs as informative despite being on
   uncatalogued hardware, and two points is thin.
4. **That a 0.6B model's curve resembles a 70B model's.** Unverified, and the reason
   the throughput grade stays `published`.
