import React, { useState } from 'react'

// Optional signup, deliberately not a wall.
//
// Nothing on this site is gated behind it. The calculator, the dataset and the paper
// are open to everyone, and the paper is CC BY 4.0 at a DOI — gating it would be both
// impossible and against the licence. What a subscriber gets is the thing that is
// genuinely new: the whitepaper, and a note when prices move.
//
// The feed link sits beside the field on purpose. Someone who would rather not give
// an address should be told, at the moment of asking, that they do not have to.
export default function Subscribe() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState({ status: 'idle' })

  async function submit(e) {
    e.preventDefault()
    if (!email.trim()) return
    setState({ status: 'sending' })
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      })
      const body = await res.json()
      if (body.ok) {
        setState({ status: 'done', message: body.message })
        setEmail('')
      } else {
        setState({ status: 'error', message: body.error, hint: body.hint })
      }
    } catch {
      setState({ status: 'error', message: 'Could not reach the server. Nothing was saved.' })
    }
  }

  return (
    <section className="sub">
      <div className="sub-copy">
        <h2>The whitepaper, and a note when prices move</h2>
        <p>
          Sign up and the whitepaper comes straight back — the self-host decision in a few
          pages, for the person who has to approve the budget rather than build the thing.
          After that, an occasional note when open-model prices actually move.
        </p>
        <p className="sub-open">
          Nothing here is behind it. The calculator, the{' '}
          <a href="https://github.com/brettleehari/tokencalci" target="_blank" rel="noopener noreferrer">data</a>{' '}
          and the <a href="/paper.pdf">paper</a> are open to everyone, and always will be.
          Prefer no email? The same price movements are on{' '}
          <a href="/feed.json">/feed.json</a>, no account needed.
        </p>
      </div>

      {state.status === 'done' ? (
        <p className="sub-done">{state.message}</p>
      ) : (
        <form className="sub-form" onSubmit={submit}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            aria-label="Email address"
            autoComplete="email"
            required
          />
          <button type="submit" disabled={state.status === 'sending'}>
            {state.status === 'sending' ? 'Sending…' : 'Send the whitepaper'}
          </button>
        </form>
      )}

      {state.status === 'error' && (
        <p className="sub-error">
          {state.message}{state.hint ? ` ${state.hint}` : ''}
        </p>
      )}
    </section>
  )
}
