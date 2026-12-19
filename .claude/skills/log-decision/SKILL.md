---
name: log-decision
description: Append a decision to docs/decisions.md in the house format. Use when a real choice between alternatives has just been made.
argument-hint: <short title>
---

Append one entry to `docs/decisions.md` for the decision `$ARGUMENTS`.

- Put it at the end of the section it belongs to (Realtime, Money and market data, Product and UI, Platform and tooling) as `### NNN. Title`, numbered one higher than the highest number in the file. Numbers are ids: never renumber.
- Three to six short bullets: **Chose**, **Why** (name the bug that triggered it, if there was one), **Rejected**. Add **Cost** and **Revisit when** only when they carry a real fact.
- Write it in the first person, plainly. State the trade-off that was given up.
- Only log real decisions: there was an alternative and a reason. Library defaults, obvious choices and lists of fixes do not get an entry.
- If the decision reverses an earlier one, do not rewrite the old reasoning. Add a **Changed:** line saying what it replaced and which entry, and update or retire the old entry.
