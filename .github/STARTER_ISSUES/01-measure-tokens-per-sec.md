**Title:** Measure tokens/sec on your GPU — the project's weakest number
**Labels:** help wanted, measurement

Throughput is the one layer graded `published` rather than `measured`: ten of eleven
anchors come from a single third-party benchmark run, and the model has **no
batch-size term and no GPU-count term at all**. Every cost figure flows through it,
so it is the number a determined reader dismisses first — and an independent costing
([Ornn Data](https://data.ornn.com/publications/the-economics-of-open-weight-inference))
implies our level is roughly 4× optimistic.

**You do not need eight GPUs.** The model has no concurrency term, so a single-GPU
sweep closes a real gap on its own.

| You have | Run | What it closes |
|---|---|---|
| 1 GPU (Kaggle, Colab, anything) | `--tp 1 --conc 1,8,32,64,128,256` | the missing batch-size term |
| 2–4 GPUs | `--tp 1,2,4` | partial scaling evidence |
| 8 identical GPUs | the default sweep | §6's tensor-parallelism claim |

```bash
node scripts/benchmark-tp.mjs --model Qwen/Qwen3-30B-A3B --precision fp8 --tp 1 --conc 1,8,32,64,128,256
npm run bench:validate -- data/benchmarks/<your-file>.json
```

No GPU? `npm run bench:cloud -- --survey` prices the market and needs no account; a
rented sweep costs about $4. See [docs/credentials.md](../../docs/credentials.md) for
free routes, and [data/benchmarks/README.md](../../data/benchmarks/README.md) for how
to submit.

**A result that contradicts the paper is more welcome than one that confirms it.**
