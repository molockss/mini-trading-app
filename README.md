# Numo (نمّو)

A mini trading app: a live stock list, a stock detail page with a historical chart, and a watchlist. It ships as a responsive web app and an Expo app, both on one shared core, with a mock market server that behaves like a real feed. English and Arabic.

| The brief asked for                                     | Web                                            | Mobile        |
| ------------------------------------------------------- | ---------------------------------------------- | ------------- |
| Stock list with name and live price                     | `/markets`                                     | Markets tab   |
| Stock detail with live price and a chart across periods | `/stocks/AAPL`                                 | tap any stock |
| Watchlist                                               | star any stock, then `/markets?view=watchlist` | Watchlist tab |

![Home, stock detail and the Arabic layout](docs/screenshots/overview.png)

Numo comes from نمو, "growth".

## Run it

Requires Node 22 or newer and pnpm 9.

```bash
pnpm install
pnpm dev                                  # market server on :4000, web on :3000
pnpm --filter @trading/mobile start       # Expo; press i, a, or scan the QR code in Expo Go
pnpm check                                # format, lint, typecheck, tests
```

The mobile app finds the market server on the machine running Expo, so the phone and that machine must be on the same network (Expo's tunnel mode will not reach it). To point either app somewhere else, set `NEXT_PUBLIC_MARKET_API_URL` and `NEXT_PUBLIC_MARKET_WS_URL` (web) or `EXPO_PUBLIC_MARKET_API_URL` and `EXPO_PUBLIC_MARKET_WS_URL` (mobile).

## What is in the repo

| Path                              | What it is                                                                                      |
| --------------------------------- | ----------------------------------------------------------------------------------------------- |
| `apps/web`                        | Next.js App Router. Server-rendered first paint, then the socket takes over.                    |
| `apps/mobile`                     | Expo and Expo Router, runnable in Expo Go. Home, Markets, Watchlist, stock detail, Settings.    |
| `apps/market-server`              | Mock market: REST for snapshots and history, a WebSocket for ticks.                             |
| `packages/core`                   | Contracts, money maths, the socket client, stores and React hooks. Shared by both apps.         |
| `packages/tokens`                 | Role-named colours, radii, type and motion. Web reads them as CSS variables, mobile as objects. |
| `packages/translations`           | `messages/en.json` and `ar.json`, plus the typed translator both apps use.                      |
| `docs/decisions.md`               | Every decision, what it was chosen over, and why.                                               |
| `docs/ai-workflow.md`, `.claude/` | How AI was used: rules, hooks, read-only review agents, skills.                                 |

## Beyond the brief, and why

Three things here were not asked for. Each is small and read-only, and I would cut them in this order if time were short.

- **A demo portfolio.** Home shows a balance, holdings and, on a held stock, your position. It is one mock endpoint, one tested module and one hook on the same live price store. I added it because a list of prices with no stake in them did not feel like a trading app (decisions 023 and 024). There is no buy or sell.
- **Arabic and right-to-left.** The name is Arabic and the product is for the Gulf (decision 025).
- **A brand mark and splash.** One SVG mark, two paths, shared by both apps (decision 022).

## Known limits

- **"Previous close" is a rolling 24-hour point in the mock**, and the web list receives it once with the server snapshot. A tab left open for hours shows a change measured against a stale base. A real feed sends the official close and the session date; the client would refetch on a session change.
- **No sequence numbers on ticks.** After a reconnect the client resubscribes and gets the latest price, and chart history refreshes on its own timer (every minute for 1D), but it cannot tell how many ticks it missed.
- **US dollars, whole shares** (decision 008).
- **Every row subscribes.** Fine for 20 stocks. Thousands would need a virtualised list that subscribes only to visible rows and a server that conflates ticks.
- **Top movers are ranked once**, from the server snapshot, and do not re-rank while the page is open.
- **No auth on the socket or the API.**

## The decisions that matter most

The full list is in [`docs/decisions.md`](docs/decisions.md). The short version:

- **Prices are integer cents end to end.** Floats exist only at the formatter and the chart library.
- **Live prices live outside React.** One store with a listener list per symbol, read with `useSyncExternalStore`, with ticks batched per frame. A tick re-renders the cells showing that symbol and nothing else.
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

- Deploy: web on Vercel, the market server on a host that keeps WebSockets open.
- An end-to-end smoke test in CI for the web app.
- Fix the known limits above, starting with the official close and tick sequence numbers.
- Resample old live data in the mock so long-range history has no gap after 30 days of uptime.
- Market hours. The mock trades around the clock.

## How AI was used

I worked with Claude Code throughout, one slice at a time, under rules I set and checks I can point to: a formatter hook on every edit, a lint and typecheck gate that runs when a turn ends, and two agents (QA and code review) that are given no edit or write tools. The review agent found twelve bugs in the first web slice; what it found and what changed is decision 019. The details are in [`docs/ai-workflow.md`](docs/ai-workflow.md).
