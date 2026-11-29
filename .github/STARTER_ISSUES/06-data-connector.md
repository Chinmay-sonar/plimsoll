**Title:** Add a data connector for another price or capacity source
**Labels:** help wanted, connector

Three feeds back the tool today: LiteLLM for model prices, Vast.ai for GPU rental,
OpenRouter for serving precision and uptime. Each is a small module under `server/`
that fetches, normalises and caches, with a dated snapshot committed so the app works
when the upstream is down.

**Worth adding:**

- **Another GPU marketplace** — RunPod, Lambda, TensorDock. Vast is community and
  spot capacity, so our GPU prices are a lower bound, and §10 says so. A second
  source would let us show a range instead of one number.
- **Electricity prices.** Appendix A-12 uses a single dated global constant; the US
  EIA publishes a free API, and power is a real term in the self-host side.
- **A capability benchmark.** The capability tier is the **last remaining
  `estimate`** of fourteen data layers (roadmap 1.3). A sourced score would close it.

Follow the shape of `server/gpuprices.js`: fetch, normalise, cache with a TTL, fall
back to a committed snapshot, and always carry an `asOf` date. Add your layer to
`server/api.js` `sources()` with an honest confidence grade and its principal
limitation — METHODOLOGY.md is generated from that, so it documents itself.
