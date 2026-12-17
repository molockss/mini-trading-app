---
name: log-decision
description: Append a decision to docs/decisions.md in the house format. Use when a real choice between alternatives has just been made.
argument-hint: <short title>
---

Append one entry to `docs/decisions.md` for the decision `$ARGUMENTS`.

- Number it one higher than the last entry, zero-padded to three digits.
- Four bullets, each one or two sentences: **Chose**, **Why**, **Rejected**, **Likely question** (the question a reviewer would ask, followed by the honest answer).
- Write it in the first person, plainly. State the trade-off that was given up.
- Only log real decisions: there was an alternative and a reason. Library defaults and obvious choices do not get an entry.
- If the decision changes an earlier one, do not rewrite history. Add a new entry that says which one it supersedes.
