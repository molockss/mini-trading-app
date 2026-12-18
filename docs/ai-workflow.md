# How this was built with AI

## Principle

Each Claude Code mechanism is used for the one thing it is good at:

| Need                          | Mechanism                     | Where                   |
| ----------------------------- | ----------------------------- | ----------------------- |
| Facts every session needs     | `CLAUDE.md` (advisory, short) | root                    |
| Topic rules for certain files | Path-scoped rules             | `.claude/rules/`        |
| Things that must always run   | Hooks (deterministic)         | `.claude/settings.json` |
| Repeated procedures           | Skills                        | `.claude/skills/`       |
| Checking the work             | Review-only agents            | `.claude/agents/`       |

`CLAUDE.md` starts small and gains a rule only when something goes wrong. Its git history is the record of that.

## The loop

Every slice goes through the same six steps:

1. **Decide.** Claude lays out the slice's real choices with a recommendation. I choose.
2. **Build.** That slice only, nothing ahead of it.
3. **Gate.** `/slice-gate` runs format, lint, typecheck and tests, then the `qa-guard` agent tries to break the running app and the `reviewer` agent reads the diff cold.
4. **Review.** I look at the result running, not only the diff, and reject what I would not ship. The first design was thrown out this way, and so was the first home screen.
5. **Commit.** Small commits with a one-line message. In the first hour the server and core were built in one burst and split into commits afterwards, which is why several share a timestamp; from the web app onwards each commit follows its own gate, and the review and QA fixes are their own commits. The later rounds did not work that way. The scale round and the review-fix round were each built together across the server, core and both apps, and committed afterwards in layers (server and core, then web, then mobile, then docs). So for those rounds the commit order is not the order the work was done in, and one commit is not one gate. The review-fix round is the plainest case: its four commits (`5b1b223`, `d5d8e0e`, `0a2cdb9`, `51fd209`) were cut from one working tree after the work was finished, and `pnpm check` ran on the whole tree, not on each commit. The first of them does not install on its own. Its `pnpm-lock.yaml` already lists the mobile test dependencies (`jsdom`, `react-dom`, `@testing-library/react`, `@vitejs/plugin-react`, `@types/react-dom`) that `apps/mobile/package.json` only gains two commits later in `0a2cdb9`, so a frozen-lockfile install fails at `5b1b223` and `d5d8e0e`. Only the last commit of each round is a green state. Do not bisect inside a round.
6. **Log.** Decisions go into `docs/decisions.md`.

## One session first, parallel agents later

The first slices were built by one session at a time, because they depended on each other: server, then core, then web, then mobile. Agents were used where the work was independent: design research, QA, code review and a hiring-side review of the whole repo. The first exception was the Arabic work, where a second agent built the mobile half while the main session built the web half.

From the scale work onwards the build changed shape, and decision 006 records it:

- **Contract first.** The server and core changes for a feature (pagination, the tick protocol, the session, the shared view logic) were built and tested before any screen used them.
- **Two builders.** One agent built the web half and another the mobile half, in parallel, each inside its own app and against that contract.
- **One coordinator.** A single session reviewed the builders' screenshots and reports, resolved conflicts, and made every change to shared code itself.
- **Review-only everywhere else.** Design and research agents were told not to write. The `qa-guard` and `reviewer` agents have no Edit or Write tool, but they do have a shell so they can run the checks and drive the app. So "read-only" is an instruction they are given, not a sandbox.

### What went wrong with that

- **Two agents drove one iOS simulator at the same time.** I was testing by hand and saw lists scroll by themselves. It took an investigation to trace it to another agent's automated swipes. The rule now is one driver per simulator.
- **A contract change in core broke the running apps** until the mock server was restarted. Restarting it after a contract change is now a rule.
- **An agent left debug logging in a list component.** It was found and removed, and "no debug network calls or logging left in components" is now a rule.
- **Agents were cut off mid-task by a usage limit** and resumed later. Because each builder stayed inside its own app, a half-finished screen in one did not block the other.

### What the review loop caught

- **Two bases for one number.** The list showed +1.78% for a stock while its detail page showed −0.35%. The list measured from the previous close and the detail page from the first point of the 1D chart. Decision 035.
- **Search ranked small tickers above Apple for "ap".** Decision 031.
- **An empty watchlist that could only be reached by typing the URL** on web. Decision 030.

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

## Session notes: logo, journeys, Arabic

- The logo came from three AI-generated directions that were then critiqued against each other. Two of the three critiques ranked the Arabic letterform first and named the same flaw (it read as a "U"), so the shape was changed before it was built (decision 022).
- I rejected the home screen a second time: "Most of the market is falling" read as amateur. Looking at shipped apps end to end, not screen by screen, showed two missing journeys: holdings under the balance and a position on a held stock (decisions 023 and 024).
- A hiring-side review agent read the repo as a skeptical panel would. It found stale documents, a design spec for a design that never shipped, and no tests in the web app. Those were fixed or listed under known limits in the README.
- What the agents missed: the cold code review did not catch that "previous close" in the mock is a rolling 24-hour point. The hiring-side review did.

## Session notes: scale, discovery, Home

- **Asked for:** the same app at 5,000 stocks, then a Markets screen and a Home that make sense at that size.
- **Order of work:** server and core first (paged list, ranked search, batched ticks with sequence numbers, the session, micro-shares), with tests, then web and mobile in parallel.
- **I changed:** Markets from a list into discovery after running it at 5,000 stocks (decision 030), and Home into balance and chart (decision 037).
- **Left out on purpose:** buy and sell, a halal label, a "popular" list, an A to Z rail (decision 040).
- **Measured, not assumed:** rows in the DOM, subscribed symbols, server timings and refetch requests after a reconnect. The numbers and how they were taken are in the README.
- **Not done:** Android was not run, and a fast fling on mobile was not measured. Both are in the README's known limits.
- **Rules added:** one line each in `CLAUDE.md` and `.claude/rules/`, for the failures listed above.

## Session notes: review fixes

- **Asked for:** four reviewers reading the repo, then a fix round for what they found.
- **What they caught:**
    - A closed market showed 0.00% on every stock and empty Gainers and Losers, because the previous close rolled at the bell (decision 041).
    - Sparklines were coloured by their own slope, so a line could be green beside a red change. The colour now follows the sign of the change.
    - The client could ask for more than the 500 symbols a connection may hold, and never learned which were refused (decision 042).
    - Counts in the docs had gone stale: tests per package, what the end-to-end run asserts, the order-store size.
- **Rejected from the audit as over-engineering:** partial prerendering, Storybook, Sentry and OpenTelemetry, a service worker, MSW, a virtualisation library and a binary socket protocol. Each has one line of reasoning under "Left out on purpose" in the README.
- **Added in the same round:** a content security policy with a nonce (045), error boundaries at four levels (046), a web-vitals reporter (048), the idle close (044), screen-level tests for mobile, and hooks lint for core and mobile.
- **Not done:** Android is still not run.

A second review of that round caught four more bugs: returning to a hidden tab could open two connections; a phone list stopped paging if it reached the end during a refetch; the Reconnecting chip vanished while the feed was paused, because an open socket counted as live; and the 1D chart repeated axis labels. They are decisions 053 and 058. The same reviewer said the fix round read as a firehose and that the README's three-minute read was gone, so I cut the README back to about 100 lines and moved the rest to `docs/engineering-notes.md`.
