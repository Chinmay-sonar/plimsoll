# tokencalci

**Open weights are not open inference.** A weight file is an artefact; a served token
is a system. This project measures the distance between them.

It is four things that have to agree with each other:

- a **paper** making an argument about the ten layers between a checkpoint and a
  billable token
- a **calculator** that prices those layers for a specific model and workload
- a **dataset** of what inference actually cost, month by month
- a **measurement programme** that spends real money to check the numbers nobody
  publishes

---

## The spine

**There is one source of truth, and it is the paper.**
[`docs/from-free-weights-to-reliable-tokens.md`](https://github.com/brettleehari/tokencalci/blob/main/docs/from-free-weights-to-reliable-tokens.md)

Not a convention — an enforced one. The calculator and the paper are computed from
the same model, so changing `client/src/hwcalc.js` changes what the paper claims.
Two tests hold the line:

- **The golden transcript.** `scripts/paper-figures.mjs` regenerates every number the
  paper publishes, deterministically, from pinned snapshots. Change the cost model and
  the test fails *and names the figures you moved.*
- **Paper consistency.** When the paper retracts a claim, the app may not keep saying
  it. The test holds withdrawn phrasings and fails anywhere they survive — UI copy,
  docs, comments. It found seven on first run.

A spine you cannot violate by accident is the only kind that holds.

## The leaves

Seven, with different rules. Collapsing them into one document is what makes
documentation rot, because the parts have different lifetimes and different standards
of evidence.

| Leaf | What it is | Changes when |
|---|---|---|
| **[The Argument](The-Argument)** | the paper | evidence changes, deliberately, with a DOI version |
| **[The Calculator](The-Calculator)** | the tool | the model improves, or the catalogue moves |
| **[The Dataset](The-Dataset)** | price history + daily observations | daily, automatically, append-only |
| **[The Measurement Programme](The-Measurement-Programme)** | GPU benchmarks | when somebody pays |
| **[The Pipeline](The-Pipeline)** | how data arrives and drifts are caught | rarely; it is infrastructure |
| **[Governance](Governance)** | who decides, and how | by amendment, in the open |
| **[The Assumption Register](The-Assumption-Register)** | **what the whole thing rests on** | whenever an assumption is tested |

## Start with the assumptions

If you read one page, read **[The Assumption Register](The-Assumption-Register)**.

Every number here traces to an input or a dated feed, and the ones that trace to a
*judgement* are listed there with how load-bearing they are. A document that names its
assumptions is an engineering document you can argue with. One that hides them is a
sermon.

That is the whole posture of this project, and it is why a result contradicting the
paper is more welcome here than one confirming it.

---

## For contributors

- **[Contributing](https://github.com/brettleehari/tokencalci/blob/main/CONTRIBUTING.md)** — setup, conventions, and what is most useful
- **[Good first issues](https://github.com/brettleehari/tokencalci/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)** — 15 open
- **[Review guide](https://github.com/brettleehari/tokencalci/blob/main/.github/REVIEW.md)** — the ten traps specific to this repository, each of which has already cost it something

The highest-value contribution needs no knowledge of the codebase: **reproduce a
measurement.** It costs about five cents and it is the only thing that can mark a
result `verified`, because that requires an operator who is not the maintainer.
