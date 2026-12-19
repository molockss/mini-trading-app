# How this was built with AI

I built this with Claude Code. Everything it works under is committed: `CLAUDE.md`, `.claude/rules/`, `.claude/skills/`, `.claude/agents/` and the hooks in `.claude/settings.json`. The first section is what the AI got wrong and what now stops each mistake.

## What went wrong

- The first design brief the AI wrote asked for "calm", and the first web build looked basic. I rejected it in the running app and overruled the brief. The first home screen went the same way (decision 037). Lint and tests cannot catch this, so step 4 of the loop is me using the running app.
- The reconnect logic trusted the browser to report a dead connection, which can take a minute on a dead network, and the 1D chart drifted into a "last few minutes" view. The cold `reviewer` caught both after the first web slice, among twelve bugs the build session had missed. Both were confirmed in a running app before and after the fix (decision 011). Reconnect changes now need a test where `close()` never calls back (`.claude/rules/realtime.md`, the `hangsOnClose` cases in `packages/core/src/socket/marketSocket.test.ts`). The 1D chart is drawn from the session's open (`apps/market-server/src/sim/market.test.ts`).
- The mock's previous close was a rolling 24-hour point. The cold review missed it and a later read of the whole repo found it. A later version rolled the previous close at the bell, so a closed market showed 0.00% on every stock and empty Gainers and Losers (decision 041). `.claude/rules/money.md` now says it rolls at the next open, and `market.test.ts` holds the session change through the closed period.
- The client could ask for more than the 500 symbols a connection may hold, and never learned which ones were refused (decision 029). A review round found it. The cap is a line in `.claude/rules/realtime.md` and is tested on both ends (`marketSocket.test.ts`, `apps/market-server/src/server.test.ts`).
- Sparklines were coloured by their own slope, so a green line could sit beside a red change. Same review. `.claude/rules/design.md` ties the colour to the sign of the change.
- React Native printed "96,862,297" where the web printed "96.9M", because its engine has no `Intl` compact notation. Only running the app on a simulator showed it. `.claude/rules/money.md` bans compact notation and names the formatters to use.
- A second review of the fix round found four more bugs. Returning to a hidden tab could open two connections, and the Reconnecting chip vanished while the feed was paused because an open socket counted as live (decision 011).
- Two agents drove one iOS simulator at the same time. I was testing by hand, saw lists scroll by themselves, and traced it to another agent's swipes. `CLAUDE.md` now says one driver per simulator or browser.
- A contract change in core broke the running apps until the mock server was restarted, and an agent left debug logging in a list component. Each is one line in `CLAUDE.md` now.
- Some rounds were committed in pieces afterwards, so only the last commit of those rounds passes the checks. `CLAUDE.md` now asks for every commit to install and pass `pnpm check` on its own.

## Where Claude pushed back, and where I did

- Claude pushed back on copying an existing Tailwind token plugin as it was (colour-named tokens, no dark theme), on MMKV and Unistyles for mobile (neither runs in Expo Go), and on building with a swarm of agents. I agreed, and kept to one builder until the scale work (see "Who builds" below).
- I made the phone app a deliverable rather than a stretch goal, asked for design references from shipped apps before any UI code, and turned Markets from a list into discovery after running it at 5,000 stocks (decision 030).
- For the logo, Claude drew three directions and critiqued them against each other. Two critiques named the same flaw in the Arabic letterform (it read as a "U"), so the shape changed before it was built.

## The setup

| Need                          | Mechanism                     | Where                   |
| ----------------------------- | ----------------------------- | ----------------------- |
| Facts every session needs     | `CLAUDE.md` (advisory, short) | root                    |
| Topic rules for certain files | Path-scoped rules             | `.claude/rules/`        |
| Things that must always run   | Hooks (deterministic)         | `.claude/settings.json` |
| Repeated procedures           | Skills                        | `.claude/skills/`       |
| Checking the work             | Review-only agents            | `.claude/agents/`       |

`CLAUDE.md` started small and gains a line only when something goes wrong. Its git history is the record of that. One hook runs Prettier on every file Claude edits (`.claude/hooks/format.sh`). Another stops Claude from ending a turn while lint or typecheck fails (`verify.sh`). The skills are `/slice-gate` and `/log-decision`.

The `qa-guard` and `reviewer` agents have no Edit or Write tool. They do have a shell, so they can run the checks and drive the app. Not changing files through the shell is an instruction they are given, not a sandbox.

## The loop

1. **Decide.** Claude lays out the slice's real choices with a recommendation. I choose.
2. **Build.** That slice only, nothing ahead of it.
3. **Gate.** `/slice-gate` runs format, lint, typecheck and tests. Then `qa-guard` works through `docs/qa/checklist.md` against the running app, and `reviewer` reads the diff cold.
4. **Review.** I look at the result running, not only the diff, and reject what I would not ship.
5. **Commit.** Small commits with a one-line message.
6. **Log.** Real decisions go into `docs/decisions.md`.

## Who builds

The first slices were built by one session at a time, because each depended on the last: server, then core, then web, then mobile. Parallel agents write code faster than I can review it, so agents only verified.

From the scale work onwards the server and core change for a feature was built and tested first. Then one agent built the web half and another the mobile half, each inside its own app. One coordinating session reviewed their screenshots and made every change to shared code. When a usage limit cut the builders off mid-task, a half-finished screen in one app did not block the other.

The things I chose to leave out after the review rounds are under "Left out on purpose" in `docs/engineering-notes.md`.
