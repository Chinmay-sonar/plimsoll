**Title:** Good first issue: make an estimate shareable via URL
**Labels:** good first issue, help wanted

There is currently **no URL state at all**. Someone who builds an estimate cannot
send it to their CTO, paste it in a thread, or link it in a comment. The roadmap
calls this the single largest miss, and for a tool whose growth depends on being
passed around, it is.

**What to do:** encode the workload and model selection in the query string, read it
back on load, and update it with `history.replaceState` as inputs change — no
reload, no router dependency. The state lives in `client/src/Decide.jsx`.

Keep it readable: `?model=llama-70b&req=200000&in=2000&out=500` beats a base64 blob,
because people edit these by hand and quote them in arguments.

Worth a test that a round-trip through the query string preserves the estimate.
