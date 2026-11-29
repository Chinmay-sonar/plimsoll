**Title:** Review the methodology — tell us which assumption you would not accept
**Labels:** help wanted, methodology

[METHODOLOGY.md](../../METHODOLOGY.md) lists every assumption, constant and data
source with a confidence grade. It is generated from the running model, so it cannot
drift from the code.

We are asking people who serve models for a living to read it and say which
assumption they would refuse. Specifically:

- **Workspace 8%, collective buffers 4%, fragmentation 7%** of weight size. Three
  assumed fractions that decide whether a model fits one card — and §8 documents a
  case (gpt-oss-120b) where they alone move the answer, against an independent
  costing that served it on a single card where this tool will not.
- **Per-stream decode at 30 tokens/second.** Concurrency is strictly proportional to
  its inverse. Halving it moves cost ~22% and replica VRAM by a third.
- **Prefill counted at 1/10 of a decode token.** A single scalar standing in for
  prefill/decode disaggregation, which is now standard in every major serving stack.
- **Tensor parallelism adds no throughput.** A modelling assumption, not a
  measurement — see issue #1.

You do not need to run anything. "That number is wrong and here is what I see in
production" is a complete and valuable contribution. Open an issue per assumption.
