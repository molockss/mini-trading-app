---
name: slice-gate
description: Gate a finished slice before it is committed. Runs the checks, then the qa-guard and reviewer agents, and loops until both are clean.
argument-hint: <slice name>
disable-model-invocation: true
---

Gate the slice named `$ARGUMENTS`.

1. Run `pnpm check`. Fix anything that fails before going further.
2. Launch the `qa-guard` agent and the `reviewer` agent in parallel. Tell each which slice just landed. Give them the diff range, not your reasoning.
3. Fix every blocker and every "should fix" you agree with. If you disagree with a finding, say why instead of silently skipping it.
4. If anything was fixed, run both agents again. Repeat until QA returns PASS and the reviewer has no bugs or broken rules left.
5. Report to the owner: what was found, what was fixed, what was left and why, and anything QA listed under "Not covered".
6. Commit in small steps with one-line messages and push each one.

A slice is not done while `pnpm check` fails or QA reports a blocker.
