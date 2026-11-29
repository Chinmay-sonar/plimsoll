**Title:** Add a missing GPU or open-weight model to the catalogue
**Labels:** help wanted, data

The catalogue is hand-maintained (Appendix A-8) and it is decaying measurably:
matched models fell from 36 to 32 between October and November 2026, and 23 of 55
now have no live provider match.

**Known missing models:** Mistral Large 4 (1T total / 49B active, open weights
2026-10-29), Kolibri (Aleph Alpha, 2026-10-03), DeepSeek-V4.1-Flash (2026-10-17),
Qwen4-Max (2026-11-11).

**GPUs:** the catalogue is datacentre silicon — H100, A100, H200, B200, L40S,
RTX 4090. The community most likely to use this runs 3090s, 4090s and Mac Studios.
Adding a consumer card means an entry in `GPU_BANDWIDTH` and `VAST_NAMES`.

For a model you need: parameters (total and active — active matters more for
mixture-of-experts), licence, context length, release date, and ideally the attention
architecture (see issue #4). `MODELS` in `client/src/hwdata.js`.

Running `npm test` will tell you if your entry breaks any published figure.
