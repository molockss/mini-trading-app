# Numo (نمّو)

A mini trading app: a live stock list, a stock detail page with a historical chart, and a watchlist. It ships as a responsive web app and an Expo app, both on one shared core, with a mock market server that behaves like a real feed.

Numo comes from نمو, "growth".

## Run it

Requires Node 22 or newer and pnpm 9.

```bash
pnpm install
pnpm dev                                  # market server on :4000, web on :3000
pnpm --filter @trading/mobile start       # Expo; press i, a, or scan the QR code in Expo Go
pnpm check                                # format, lint, typecheck, tests
```

The mobile app finds the market server on the machine running Expo. To point either app somewhere else, set `NEXT_PUBLIC_MARKET_API_URL` and `NEXT_PUBLIC_MARKET_WS_URL` (web) or `EXPO_PUBLIC_MARKET_API_URL` and `EXPO_PUBLIC_MARKET_WS_URL` (mobile).

## What is in the repo

| Path                              | What it is                                                                                      |
| --------------------------------- | ----------------------------------------------------------------------------------------------- |
| `apps/web`                        | Next.js App Router. Server-rendered first paint, then the socket takes over.                    |
| `apps/mobile`                     | Expo and Expo Router, runnable in Expo Go. Markets, Watchlist, stock detail.                    |
| `apps/market-server`              | Mock market: REST for snapshots and history, a WebSocket for ticks.                             |
| `packages/core`                   | Contracts, money maths, the socket client, stores and React hooks. Shared by both apps.         |
| `packages/tokens`                 | Role-named colours, radii, type and motion. Web reads them as CSS variables, mobile as objects. |
| `docs/decisions.md`               | Every decision, what it was chosen over, and why.                                               |
| `docs/ai-workflow.md`, `.claude/` | How AI was used: rules, hooks, read-only review agents, skills.                                 |

## The decisions that matter most

The full list is in [`docs/decisions.md`](docs/decisions.md). The short version:

- **Prices are integer cents end to end.** Floats exist only at the formatter and the chart library.
- **Live prices live outside React.** One store per symbol, read with `useSyncExternalStore`, with ticks batched per frame. A tick re-renders the cells showing that symbol and nothing else.
- **One socket for the whole app.** Subscriptions are reference-counted, so twenty rows and a detail page share a connection and unsubscribe themselves.
- **The connection is assumed to fail.** Jittered backoff, a heartbeat watchdog that does not wait for the browser to report a dead peer, and an honest status chip.
- **The first paint is real data.** The server renders a snapshot; the client keeps whichever of snapshot and live tick is newer.
- **The watchlist sits behind a storage interface.** localStorage on web, AsyncStorage on mobile, an API later, with no change to the store.
- **The mock is deterministic.** History is a pure function of a seed and a clock, every period agrees with the others, and each ends on the live price.

## Testing failure on purpose

The dev server exposes chaos controls so the unhappy paths can be seen, not imagined:

```bash
curl -X POST localhost:4000/api/chaos -H 'content-type: application/json' -d '{"latencyMs":3000}'
curl -X POST localhost:4000/api/chaos -H 'content-type: application/json' -d '{"failureRate":1}'
curl -X POST localhost:4000/api/chaos -H 'content-type: application/json' -d '{"feedPaused":true}'
curl -X POST localhost:4000/api/chaos/drop
```

## What I would do next

- Arabic and right-to-left layout. The wordmark is bilingual; the interface is English.
- Chart scrubbing on mobile. The web chart has a crosshair; the mobile chart is read-only.
- An end-to-end smoke test in CI for the web app.
- Resample old live data in the mock so long-range history has no gap after 30 days of uptime.
- Market hours. The mock trades around the clock.

## How AI was used

I worked with Claude Code throughout, one slice at a time, under rules I set and checks I can point to: a formatter hook on every edit, a lint and typecheck gate before a turn can end, and two read-only agents (QA and code review) that cannot edit what they inspect. The review agent found twelve bugs in the first web slice; what it found and what changed is decision 019. The details are in [`docs/ai-workflow.md`](docs/ai-workflow.md).
