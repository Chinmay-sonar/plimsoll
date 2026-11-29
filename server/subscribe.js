// Optional email signup, forwarded to a real list — never stored here.
//
// Two constraints shaped this.
//
// This service runs on an ephemeral filesystem: anything written to disk is gone on
// the next deploy, and deploys happen on every push. An endpoint that appended
// addresses to a file would look like it worked and quietly lose almost all of them.
// So there is no local storage, and if no list is configured the endpoint says so
// plainly rather than accepting an address it cannot keep.
//
// The second is SECURITY.md, which says this service holds "no user accounts, no user
// data and no secrets". Forwarding to a hosted list keeps that true: the address
// passes through, consent and unsubscribe are handled by a provider built for it, and
// a breach here exposes nothing.
//
// Configure with SUBSCRIBE_WEBHOOK_URL — any endpoint accepting {"email": "..."}:
// Buttondown, Listmonk, Formspree, or an automation webhook. Optionally
// SUBSCRIBE_WEBHOOK_AUTH for an Authorization header.

const WEBHOOK = () => process.env.SUBSCRIBE_WEBHOOK_URL || null
const AUTH = () => process.env.SUBSCRIBE_WEBHOOK_AUTH || null
const CONTACT = 'https://github.com/brettleehari/tokencalci/discussions'

// Deliberately permissive. Rejecting unusual but valid addresses is a worse failure
// than forwarding one that bounces, and the list provider validates properly anyway.
const looksLikeEmail = (s) =>
  typeof s === 'string' && s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)

// Crude per-process limiter. Enough to blunt a bored script; not a security control,
// and it resets when the instance sleeps. Render's free tier does that often.
const recent = new Map()
const WINDOW_MS = 60 * 60 * 1000
const MAX_PER_WINDOW = 5

function rateLimited(ip) {
  const now = Date.now()
  const hits = (recent.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  hits.push(now)
  recent.set(ip, hits)
  if (recent.size > 5000) recent.clear()
  return hits.length > MAX_PER_WINDOW
}

export async function subscribe(req, res) {
  const email = (req.body?.email || '').trim().toLowerCase()

  if (!looksLikeEmail(email)) {
    return res.status(400).json({
      ok: false,
      error: 'That does not look like an email address.'
    })
  }

  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || 'unknown'
  if (rateLimited(ip)) {
    return res.status(429).json({
      ok: false,
      error: 'Too many attempts. Try again later.'
    })
  }

  const url = WEBHOOK()
  if (!url) {
    // Never accept an address with nowhere to put it.
    return res.status(503).json({
      ok: false,
      error: 'The mailing list is not configured yet, so this would lose your address.',
      hint: `Follow releases on GitHub, or subscribe to ${'/feed.json'} — neither needs an account.`,
      contact: CONTACT
    })
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    const upstream = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(AUTH() ? { Authorization: AUTH() } : {})
      },
      body: JSON.stringify({ email, source: 'tokencalci', subscribed_at: new Date().toISOString() })
    })
    clearTimeout(timer)

    if (!upstream.ok && upstream.status !== 409) {
      throw new Error(`list provider returned ${upstream.status}`)
    }

    return res.json({
      ok: true,
      // 409 is the usual "already subscribed" response; not an error worth showing.
      message: upstream.status === 409
        ? 'You are already on the list.'
        : 'Thanks — the whitepaper is on its way.'
    })
  } catch (err) {
    // The address is not echoed back into logs or responses.
    console.error('subscribe: forwarding failed —', err.message)
    return res.status(502).json({
      ok: false,
      error: 'Could not reach the mailing list just now. Nothing was saved, so please try again.',
      contact: CONTACT
    })
  }
}

export const subscribeConfigured = () => Boolean(WEBHOOK())
