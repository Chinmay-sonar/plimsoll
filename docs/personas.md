# Who this is for, and what their path looks like

Five people arrive here for different reasons and need different things in the first
minute. This maps each path and names where it currently breaks.

**Written to be walked, not admired.** Each journey is executable — the steps are
real commands and real URLs, and the findings below each one came from running them
rather than imagining them. Re-walk a path when you change something near it.

---

## 1. Priya — the deciding engineer

> *"My CTO asked whether we should self-host Llama 70B. I have 30 minutes and I need
> something defensible, not a number from a website."*

Staff engineer, 200-person SaaS. No prior knowledge of this tool. Sceptical of
calculators that produce confident answers. **The primary user — everything else is
downstream of serving her well.**

**Her path**

1. Lands on the site, usually from a link someone sent
2. Decides in ~20 seconds whether this is serious
3. Enters her workload — requests/day, prompt sizes
4. Reads the verdict and, crucially, *why*
5. Checks whether she can defend it: dates, sources, confidence
6. Shares it with her CTO

**What she needs that most calculators don't give her:** the ability to tell which
inputs are weak. A single confident number is worth less to her than a range with its
basis stated, because she has to answer "how do you know?" in a meeting.

**Where it breaks:** she arrives at a cold instance and waits 30–50 seconds (#34).
The throughput behind her answer is `published`, not `measured`, and whether that
reaches her depends on the badge from #18 being visible where she looks.

---

## 2. Sam — the first-time contributor

> *"Saw an issue on Twitter. I'll try one small thing and see if this is worth my
> time."*

Competent frontend developer, never contributed to open source. **Will bounce at the
first wall**, and will not tell you why.

**His path**

1. Arrives at a specific issue, not the README
2. Reads it — can he start without asking a question?
3. `git clone`, `npm install`, `npm test`
4. Finds the code, makes a change
5. Discovers the rules: sign-off, tests, no committed snapshots
6. Opens a PR and waits

**What he needs:** an issue that names the file, states what "done" looks like, and
warns him about the trap before he hits it. The traps here are unusual — a changed
golden transcript, a committed data snapshot, a retracted claim — and none are
guessable.

**Where it breaks:** historically, CI stalling at `action_required` with no
explanation (fixed), and a DCO rule that arrived mid-flight (#46). Both were
invisible to him and looked like the project being broken.

---

## 3. Dr. Chen — the sceptical reviewer

> *"Cost-model papers from individuals are usually hand-wavy. Where does this one
> break?"*

Inference systems researcher. Fair but hard to impress. **Checks claims rather than
accepting them**, and is the reader this project is actually written for.

**Her path**

1. Reads the paper, going straight to limitations
2. Picks the load-bearing claims and tries to verify them from the repo
3. Tests reproducibility: does `npm run paper:figures` match the committed transcript?
4. Looks for the weakest link
5. Decides whether to cite it, ignore it, or argue with it

**What she needs:** to find the weakness *before* she has to look for it. A paper
that names its own soft spots is one she can engage with; one that hides them is one
she dismisses.

**Where it breaks:** §6's tensor-parallelism claim is a modelling assumption, and
every multi-GPU figure flows through it (#35). She will find that in minutes. The
honest defence is that §10 says so plainly — but the gap is real.

---

## 4. The agent — machine consumer

> No human reads the docs. The schema is the contract.

Another tool, or an autonomous agent, needing serving-cost data programmatically.
**Cannot infer intent from prose** — if a number's units, date or confidence aren't
in the JSON, they don't exist.

**Its path**

1. `GET /api` to discover the surface
2. Calls endpoints and parses responses
3. Hits an error and needs it to be actionable, not decorative
4. Decides how much to trust each value — from the response alone
5. Caches, and needs to know when to re-fetch

**What it needs:** every number carrying its grade and as-of date *in the payload*.
A bare `2.07` is indistinguishable from a measurement and a guess.

**Where it breaks:** unknown until tested — which is why this persona is worth a bot
rather than an opinion.

---

## 5. Maria — the foundation evaluator

> *"What happens when this maintainer gets busy?"*

Assesses projects for a vendor-neutral foundation. Has watched many promising
one-person projects die. **Judges sustainability, not cleverness.**

**Her path**

1. `GOVERNANCE.md` — who decides, and what happens if they stop?
2. Licence coherence across `LICENSE`, `NOTICE`, `CITATION.cff`, `package.json`
3. Contribution provenance — is there a DCO or CLA?
4. Bus factor: `git log | sort -u` and the share held by one person
5. What runs without the maintainer
6. Whether the on-ramp actually works

**What she needs:** more than one maintainer. Everything else is secondary.

**Where it breaks:** `GOVERNANCE.md` names single-maintainer as the project's largest
structural risk — which is the right disclosure and also the answer to her first
question. **This is the binding constraint on the foundation goal**, and no amount of
paperwork substitutes.

---

## How to use this

**Walk a path when you change something near it.** Changing the landing page? Walk
Priya's. Changing CONTRIBUTING or an issue template? Walk Sam's.

The paths are deliberately executable — the API calls, the clone-and-test sequence,
the reproduction check — so they can be walked by a person or by an agent prompted
with the persona. Findings belong in issues, not in this file; **this file describes
the paths, not their current state**, so it stays true as the project improves.

**The order matters.** Priya is the product, Sam is the future, Chen is the
credibility, the agent is the distribution, Maria is the endgame. When two of them
want different things, that is the order to resolve it in.
