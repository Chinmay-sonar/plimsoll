# What this drives, and how you reach it

Two questions that are easy to conflate. **Outcomes** are the decisions this changes.
**Interfaces** are the surfaces through which it reaches someone. A project with good
outcomes and one interface stays a bookmark.

---

## The outcomes

Five decisions, in the order people actually hit them.

### 1. Build or rent

The headline. *Self-hosting is a fixed cost — you provision for peak and pay 24×7.
A neocloud API is variable — you pay per token and idle is free.* The deciding
variable is the duty cycle, not the model.

Most comparisons answer this by dividing a GPU hourly rate by a throughput number.
That ignores idle capacity, people, facilities and redundancy, which is why the
answer is usually wrong by multiples rather than percentages.

### 2. Which model, for this workload

Given a quality bar and a traffic shape, the shortlist changes. A model that fits on
one card beats a model that needs four for the same tokens, and that is a memory
result rather than a quality judgement.

### 3. How much hardware

Fleet size falls out of VRAM fit, KV cache at your context length, and peak demand.
This is the number people most often guess and most often get wrong, because KV runs
from 2% to 79% of a replica depending on attention architecture.

### 4. When it flips

Break-even, as a duty cycle and as tokens/day. The useful form of the answer is not
"self-host" but "self-host above roughly this volume."

### 5. Whether to believe a published break-even

The one this project exists for. Most break-even figures come from parties selling
one side of the comparison. This one shows its arithmetic, grades every input, and
records the corrections that weakened its own conclusions.

> **The meta-outcome.** Every number carries its source, date and confidence grade.
> That turns the output from *a number* into *a defensible artefact* — which is what
> someone needs when they have to answer "how do you know?" in a meeting. Strip the
> provenance and this is just another calculator.

---

## The interfaces

Six surfaces, four of which exist.

### 1. The live application

<https://tokencalci.onrender.com> — the primary surface. Enter a workload, read a
verdict, see the decomposition.

**State:** live. Cold start is 30–50s on the free tier ([#34](../../issues/34)).

### 2. Shareable artefacts

The distribution layer: what someone can hand to a colleague. Each is a different
place an estimate lands.

| Artefact | What it is | State |
|---|---|---|
| URL state | the address bar reproduces an estimate | **done** (#43) |
| Copy summary | text for Slack or a ticket | done; link missing ([#44](../../issues/44)) |
| Copy as Markdown | a table that survives a paste | [#50](../../issues/50) |
| Link preview | OG card, so a shared link looks like something | **done** (#48) |
| Per-estimate card | the preview shows *this* verdict | [#52](../../issues/52) |
| Share buttons | X, LinkedIn, Reddit, HN | [#49](../../issues/49) |
| Embeddable badge | live figure in a README | [#33](../../issues/33) |
| Print | an estimate that fits a board deck | [#51](../../issues/51) |

**The rule for all of them:** a shared artefact is the most decontextualised form
this tool takes. The as-of date and the confidence grade travel with it or the
artefact is worse than nothing.

### 3. The JSON API

`GET /api/*` — unauthenticated, open CORS, read-only, rate limited to 240/min.
Nine endpoints, self-describing from `/api`.

Serves committed snapshots, so it answers without calling anything paid. Every
response carries its as-of date.

**State:** live. Never walked adversarially until recently.

### 4. The agent skill

[`SKILL.md`](../SKILL.md) — a Claude Skill definition wrapping the API, so an agent
can answer "should I self-host this?" without a human reading documentation.

**State:** exists. Needs checking against what the API actually returns.

### 5. MCP server — **does not exist**

The gap. The API is already read-only, stateless and JSON, which is close to ideal
for Model Context Protocol. An MCP server would put this inside Claude Desktop,
Cursor and anything else speaking MCP — as a tool an agent reaches for, rather than
a site someone remembers to visit.

**Being in someone's MCP config is stickier than being in their bookmarks.**

See [#57](../../issues/57).

### 6. The research artefacts

Not software, and the most durable surface here.

- The **paper**, with a DOI, citable and versioned
- The **price dataset** — 21 monthly points reconstructed from git history, not
  published anywhere else we can find
- The **observation log** — daily, append-only, committed
- The **measurements** — with their costs and failures recorded

Datasets get cited. Calculators do not.

---

## How these relate

```
   outcomes ──────────────────────────────────────────
      │                                               │
   one engine: modelEconomics() + the cost model      │
      │                                               │
   ┌──┴───────┬──────────┬───────────┬────────────┐   │
   web app    shareables   JSON API    SKILL.md   MCP │
                              └──────────┴─────────┘  │
                                   machine-facing      │
                                                       │
   paper · dataset · measurements ─────────────────────┘
                 (the evidence all of it rests on)
```

**One engine, many surfaces.** Every interface computes from the same
`modelEconomics()` call. That is deliberate and worth protecting: the moment a
surface re-implements arithmetic, it starts disagreeing with the paper, and the
project's whole claim is that they cannot disagree.

If you add a surface, derive it. Do not reimplement it.
