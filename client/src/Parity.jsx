import React, { useMemo } from 'react'

// SERVING PARITY.
//
// A team hosting a model themselves has no reference for what "running this
// properly" looks like — no status page to compare against, and no convention for
// what a serving operation should be able to say about itself.
//
// Providers do have one. The fields a neocloud publishes are a usable specification
// for what a local operation ought to measure.
//
// This section used to argue that throughput and latency were "in the schema and
// populated for nobody". That was measured anonymously, and it was wrong: OpenRouter
// serves both, to authenticated callers, for 94% of endpoints. The corrected version
// of the argument is stronger. Nobody *self-reports* speed — it is measured FOR the
// market by an intermediary, over a 30-minute window, at a batch size and context
// length the buyer never sees and did not choose.
//
// And those unseen conditions dominate: the same weights served by different
// providers differ by up to 51x in observed throughput. Which is the whole thesis.
// Speed is not a property of the model. It is a property of the deployment, and the
// one number a self-host operator can measure at their own batch profile — the only
// profile that determines their cost.
//
// Everything on the left is computed from the weekly snapshot rather than asserted,
// so the benchmark moves when the market does.

const PARITY = [
  { pub: 'Price per 1M in / out', local: 'Loaded cost per 1M, with idle separated',
    why: 'Your cost is fixed and theirs is variable. Unit cost only becomes comparable after dividing by tokens you actually served.' },
  { pub: 'Context length offered', local: 'Context you can serve at your concurrency',
    why: 'A memory result, not a model property. Providers disagree with each other about it on the same model.' },
  { pub: 'Uptime, 1d and 30m', local: 'Availability, measured the same way',
    why: 'Gives you a number to compare against instead of an impression.' },
  { pub: 'Serving quantisation', local: 'Your precision, and who validated quality',
    why: 'Disclosed by two thirds of endpoints. You chose yours, so you have no excuse for not stating it.' },
  { pub: 'Status', local: 'Whether you shed load, and on what policy',
    why: 'Admission control is a decision even when nobody makes it.' },
  { pub: 'Throughput, measured by the gateway', local: 'Throughput at YOUR batch profile',
    why: 'No provider self-reports speed; an intermediary measures it over 30 minutes at a batch size and context length you never see. The same weights differ severalfold between providers, so those hidden conditions are the answer — and yours are the only ones that set your cost.' },
  { pub: 'Latency, measured by the gateway', local: 'TTFT and inter-token latency, at p95',
    why: 'Published as a median over gateway traffic. A median hides the tail, and the tail is what your users feel.' },
  { pub: null, local: 'Goodput against a stated objective',
    why: 'Nobody publishes it. Most teams have no objective to miss. Stating one is most of the work.' }
]

export default function Parity({ orInfo }) {
  const stats = useMemo(() => {
    const d = orInfo?.disclosure
    if (!d?.endpoints) return null

    // How differently can the same weights behave? Computed over models with at
    // least two providers reporting, because a one-provider model has no spread to
    // measure and would read as perfect agreement.
    const spreads = Object.entries(orInfo?.byModel || {})
      .map(([id, b]) => {
        const t = b.throughput
        if (!t || t.sampled < 2 || !t.min) return null
        return { id, factor: t.max / t.min, min: t.min, max: t.max, sampled: t.sampled }
      })
      .filter(Boolean)
      .sort((a, b) => b.factor - a.factor)

    return {
      n: d.endpoints, models: d.models,
      quantPct: d.publishes.quantization,
      upPct: d.publishes.uptime,
      tputPct: d.publishes.throughput,
      median: d.uptime?.median, p10: d.uptime?.p10, below99Pct: d.uptime?.below99Pct,
      mixed: d.mixedPrecisionModels, ctxVaries: d.contextDisagreementModels,
      worstSpread: spreads[0] || null,
      spreadModels: spreads.length,
      wideSpreads: spreads.filter((s) => s.factor >= 3).length
    }
  }, [orInfo])

  return (
    <div className="par">
      <p className="par-lede">
        A local deployment has no status page to compare itself against. A provider does —
        and what it publishes is a usable specification for what you should be measuring.
        The revealing part is <b>who</b> measures the two fields that decide whether a
        service is any good, and <b>under whose conditions</b>.
      </p>

      {stats && (
        <>
          <div className="par-stats">
            <div><b>100%</b><span>publish price and context</span></div>
            <div><b>{stats.upPct}%</b><span>publish uptime</span></div>
            <div><b>{stats.quantPct}%</b><span>declare serving precision</span></div>
            {stats.worstSpread && (
              <div className="par-zero">
                <b>{stats.worstSpread.factor.toFixed(0)}×</b>
                <span>widest throughput spread on identical weights</span>
              </div>
            )}
          </div>
          <p className="par-note">
            Across <b>{stats.n} provider-endpoints</b> on <b>{stats.models} models</b>. Median one-day
            uptime is <b>{stats.median?.toFixed(1)}%</b>, but <b>{stats.below99Pct}%</b> of endpoints sit below
            99% and the tenth percentile is <b>{stats.p10?.toFixed(1)}%</b> — on models a buyer would treat as
            interchangeable. <b>{stats.mixed} of {stats.models}</b> models are served at more than one precision
            and <b>{stats.ctxVaries} of {stats.models}</b> have providers disagreeing on context length.
            {stats.worstSpread && (
              <> Speed disagrees hardest of all: <b>{stats.worstSpread.id}</b> is served
              between <b>{stats.worstSpread.min}</b> and <b>{stats.worstSpread.max} tokens/sec</b> across
              {' '}{stats.worstSpread.sampled} providers running <i>the same weights</i>, and{' '}
              <b>{stats.wideSpreads} of {stats.spreadModels}</b> models vary by 3× or more.</>
            )} The model is not the product; the deployment is.
          </p>
          <p className="par-note">
            Throughput and latency are the exception to the pattern above: <b>{stats.tputPct}%</b> of
            endpoints have them, but no provider self-reports them — they are measured by the gateway
            over a 30-minute window, at a batch size and context length the buyer never sees. Those
            hidden conditions are what the spread is made of, which is why a number measured at
            <i> your</i> batch profile is not a nicety but the only one that prices your deployment.
          </p>
        </>
      )}

      <table className="par-table">
        <thead>
          <tr><th>A provider publishes</th><th>You should measure</th><th>Why</th></tr>
        </thead>
        <tbody>
          {PARITY.map((r, i) => (
            <tr key={i} className={r.pub ? '' : 'gap'}>
              <td>{r.pub || <em>not published at all</em>}</td>
              <td><b>{r.local}</b></td>
              <td>{r.why}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="par-foot">
        <b>The asymmetry is the useful part.</b> A local operator can be more transparent than any
        provider, because the fields providers withhold are exactly the ones a local operator can
        measure directly. Throughput, tail latency and goodput are unavailable to a buyer comparing
        vendors and trivially available to a team running its own fleet — if anyone thinks to record
        them. If a serving operation cannot produce these on request, the right conclusion is not
        that they are unimportant.
      </p>
    </div>
  )
}
