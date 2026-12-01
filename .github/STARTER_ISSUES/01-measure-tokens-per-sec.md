**Title:** Measure tokens/sec on your GPU — the project's weakest number
**Labels:** help wanted, measurement

Throughput is the one layer graded `published` rather than `measured`: ten of eleven
anchors come from a single third-party benchmark run, and the model has **no
batch-size term and no GPU-count term at all**. Every cost figure flows through it,
so it is the number a determined reader dismisses first — and an independent costing
([Ornn Data](https://data.ornn.com/publications/the-economics-of-open-weight-inference))
implies our level is roughly 4× optimistic.

**Two measurements now exist**, both single-GPU, both by the same operator:
Qwen3-0.6B at fp16 on an RTX A4000 and an RTX 4060 Ti. They put a number on the
missing concurrency term — throughput spans **11x** from concurrency 1 to 32 — and
show the scaling shape agrees across cards to 4.7% while the level differs by 26.9%.

**What is still missing, and what would help most:**

1. **A second operator.** Both existing runs are mine, so the independence check
   correctly refuses to mark either `verified`. Reproducing one of them costs about
   **five cents** and is the single highest-value contribution here. It does not
   matter if you disagree with the numbers — that is a result too.
2. **Tensor-parallel scaling.** Everything measured so far is one GPU, so none of it
   speaks to §6's claim. Any box with 2+ identical cards tests it.
3. **A catalogue GPU.** The A4000 and 4060 Ti are not in the catalogue, so ingest
   reports them unmapped and the throughput grade stays `published`. An H100, A100,
   L40S or 4090 run would change that.

**You do not need eight GPUs**, and you do not need an hour.

| You have | Run | What it closes |
|---|---|---|
| 1 GPU (Kaggle, Colab, anything) | `--tp 1 --conc 1,8,32,64,128,256` | the missing batch-size term |
| 2–4 GPUs | `--tp 1,2,4` | partial scaling evidence |
| 8 identical GPUs | the default sweep | §6's tensor-parallelism claim |

```bash
# on your own GPU
node scripts/benchmark-tp.mjs --model Qwen/Qwen3-30B-A3B --precision fp8 \
  --tp 1 --conc 1,8,32,64,128,256 --prompts 32

# or rent one; --submitter is what makes your run count as independent
npm run bench:cloud -- --yes --gpus 1 --min-vram 16 --model Qwen/Qwen3-0.6B \
  --model-gb 2 --precision fp16 --tp 1 --conc 1,8,32 --prompts 16 \
  --run-minutes 25 --max-price 0.5 --max-minutes 45 --submitter "your-name"

npm run bench:validate -- data/benchmarks/<your-file>.json
```

No GPU? `npm run bench:cloud -- --survey` prices the market and needs no account. A
rented single-GPU sweep has cost **$0.04 to $0.05** in practice — see the two
committed results for the exact boxes and billed minutes.

Expect to shop for a host rather than take the cheapest. Of five machines tried on
the cheapest tier, two worked: one could not start vLLM, one could not attach its
GPU at all, and one refused ssh after reporting ready. The driver prints the machine
id and `--avoid <id>` skips it. See [docs/credentials.md](../../docs/credentials.md) for
free routes, and [data/benchmarks/README.md](../../data/benchmarks/README.md) for how
to submit.

**A result that contradicts the paper is more welcome than one that confirms it.**
