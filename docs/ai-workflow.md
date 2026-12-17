# How this was built with AI

DRAFT: the session notes below are a first pass. Rewrite them in your own words before submitting.

## Principle

Each Claude Code mechanism is used for the one thing it is good at:

| Need                          | Mechanism                     | Where                   |
| ----------------------------- | ----------------------------- | ----------------------- |
| Facts every session needs     | `CLAUDE.md` (advisory, short) | root, and one per app   |
| Topic rules for certain files | Path-scoped rules             | `.claude/rules/`        |
| Things that must always run   | Hooks (deterministic)         | `.claude/settings.json` |
| Repeated procedures           | Skills                        | `.claude/skills/`       |
| Checking the work             | Read-only agents              | `.claude/agents/`       |

`CLAUDE.md` starts small and gains a rule only when something goes wrong. Its git history is the record of that.

## The loop

Every slice goes through the same six steps:

1. **Decide.** Claude lays out the slice's real choices with a recommendation. I choose.
2. **Build.** That slice only, nothing ahead of it.
3. **Gate.** `/slice-gate` runs format, lint, typecheck and tests, then the `qa-guard` agent tries to break the running app and the `reviewer` agent reads the diff cold.
4. **Read.** I read the diff. Anything I cannot explain is simplified or removed.
5. **Commit.** Small commits with a one-line message, pushed as they land.
6. **Log.** Decisions go into `docs/decisions.md`.

## Why no agent swarm

Parallel agents write code faster than one person can read it, and these slices depend on each other (server, then core, then web, then mobile). Agents are used where the work is independent and does not author product code: design research, QA and review.

## Session notes

### Slice 0: plan, scaffold, AI setup

- **Asked for:** a plan for the brief that mirrors the conventions of the production Next.js monorepo I work in, without copying from it.
- **Claude proposed:** web-only with a three-package monorepo; mobile as an optional stretch.
- **I changed:** mobile became a committed deliverable (the role is web and React Native). I asked for one QA agent that follows the whole build, a named-token theme, and design references from Mobbin before any UI code.
- **Claude pushed back on:** copying our existing Tailwind token plugin as-is (colour-named tokens, no dark theme), using Unistyles/MMKV on mobile (not Expo Go runnable), and building with a swarm.
- **Caught before it cost time:** TypeScript 7 is outside the supported range of typescript-eslint; Expo pins an exact React version that the web app has to share.
- **Research used:** the Claude Code docs on memory, hooks, skills and subagents, and published notes from the Claude Code team on verification and keeping `CLAUDE.md` short.

## Session notes: review round and redesign

- I looked at the first web build and rejected the design as basic. The second pass (the Numo brand, the market hero, movers) is decision 017. The AI's first design brief was "calm"; that was the wrong call and I overruled it.
- The read-only reviewer found twelve bugs that the build session had not. Two would have been embarrassing in a walkthrough: the 1D chart drifting into a "last few minutes" view, and the reconnect logic trusting the browser to report a dead connection. Both were confirmed in a running app before and after the fix (decision 019).
- Lesson kept as a rule: reconnect changes need a test where `close()` never calls back (`.claude/rules/realtime.md`).
- Running the mobile app on a simulator caught something no test did: React Native prints "96,862,297" where the web prints "96.9M". That is now a rule in `.claude/rules/money.md`.
