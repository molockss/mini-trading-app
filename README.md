# Numo (نمّو)

A mini trading app: a live stock list, a stock detail page with a historical chart, and a watchlist. It ships as a responsive web app and an Expo app, both on one shared core, with a mock market server that behaves like a real feed. English and Arabic.

I built it for one person: someone in the Gulf buying US stocks from their phone, often for the first time. The market is closed for most of their day, they think in dirhams, and many read Arabic first. Those three facts decided what is on each screen, and [`docs/product.md`](docs/product.md) is that reasoning.

| The brief asked for                                     | Web                                                                                 | Mobile                                              |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------- |
| Stock list with name and live price                     | `/markets`, then `/markets/all` for the full list                                   | Markets tab, then "All stocks"                      |
| Stock detail with live price and a chart across periods | `/stocks/AAPL`                                                                      | tap any stock                                       |
| Watchlist                                               | star any stock; it shows on `/markets` and in full at `/markets/all?view=watchlist` | star any stock; Watchlist tab and a Markets section |

![Home, stock detail and the Arabic layout](docs/screenshots/overview.png)

Numo comes from نمو, "growth".

## Run it

Requires Node 22 or newer (CI runs 24, from `.nvmrc`) and pnpm 9.

```bash
pnpm install
pnpm dev                                  # market server on :4000 with 20 stocks, web on :3000
pnpm dev:scale                            # the same with 5,000 stocks
pnpm --filter @trading/mobile start       # Expo; press i, a, or scan the QR code in Expo Go
pnpm check                                # format, lint, typecheck, unit tests
pnpm test:e2e                             # Playwright; first run: pnpm --filter @trading/web exec playwright install chromium
```

The mobile app finds the market server on the machine running Expo, so the phone and that machine must be on the same network (Expo's tunnel mode will not reach it). To point either app somewhere else, set `NEXT_PUBLIC_MARKET_API_URL` and `NEXT_PUBLIC_MARKET_WS_URL` (web) or `EXPO_PUBLIC_MARKET_API_URL` and `EXPO_PUBLIC_MARKET_WS_URL` (mobile). `pnpm dev` keeps prices ticking outside US market hours; `.env.example` lists the switches.

## What is in the repo

| Path                              | What it is                                                                                          |
| --------------------------------- | --------------------------------------------------------------------------------------------------- |
| `apps/web`                        | Next.js App Router. Server-rendered first paint, then the socket takes over.                        |
| `apps/mobile`                     | Expo and Expo Router, runnable in Expo Go. Home, Markets, Watchlist, stock detail, Settings.        |
| `apps/market-server`              | Mock market: paginated REST for lists, search, history and session hours; a WebSocket for ticks.    |
| `packages/core`                   | Contracts, money maths, the socket client, stores, view logic and React hooks. Shared by both apps. |
| `packages/tokens`                 | Role-named colours, radii, type and motion. Web reads them as CSS variables, mobile as objects.     |
| `packages/translations`           | `messages/en.json` and `ar.json`, plus the typed translator both apps use.                          |
| `docs/product.md`                 | Who the app is for, what I left out, and the buy flow I designed and did not build.                 |
| `docs/decisions.md`               | Every decision, what it was chosen over, and why.                                                   |
| `docs/ai-workflow.md`, `.claude/` | How AI was used: rules, hooks, read-only review agents, skills, and what went wrong.                |

## Beyond the brief, and why

All of it is read-only. There is no buy or sell.

- **A portfolio Home.** Balance, a value chart and holdings, because "how am I doing?" is why people open an investing app (decision 037).
- **Markets as discovery.** Search, the watchlist, top movers and sectors come before the full list, because nobody browses 5,000 rows (decision 030).
- **Arabic and right-to-left.** The name is Arabic and the user is in the Gulf (decision 025).
- **Market hours and dirhams.** Open or closed with a countdown in local time, and an AED equivalent under balances, because the US session falls in the Gulf evening and night (decisions 032 and 034).
- **Scale.** The brief says a team will keep building on this, so I ran it at 5,000 stocks and fixed what broke.

## What 5,000 stocks taught the design

At 20 stocks, one request for the list and a subscription per row worked. At 5,000 neither does. The server now pages, sorts, filters and searches, and only rows on screen subscribe. Measured on a laptop against the local mock with `pnpm dev:scale`:

- **Web:** scrolled to row 5,000, the list keeps 20 to 29 rows in the DOM and the same number of subscribed symbols.
- **Mobile:** about 34 rows mounted at rest and about 78 after two pages. Subscriptions peaked at 117 with several lists stacked, against a server cap of 500.
- **Server:** the Markets overview takes 6 ms, a sector page under 2 ms, a search about 4 ms, and page 40 of a sorted scroll 2.4 ms. A list page is about 21 KB uncompressed.
- **Reconnect:** with 60 pages loaded, the web list made 0 refetch requests. Rows on screen get a fresh price when they resubscribe.

## Known limits

- **Session hours are fixed** at 14:30 to 21:00 UTC, Monday to Friday. No daylight saving, no holidays.
- **Generated history does not flatten** overnight or at weekends.
- **A page left open across the close** keeps the old previous close until its data is next fetched.
- **The scroll order is frozen as of page one** and held in server memory. A restart loses it; the client gets a 400 and restarts the list.
- **The portfolio chart is today's holdings at past prices.** The mock has no deposits or trades, so it is not an account history.
- **AED is a fixed peg** of 3.6725, not a live rate.
- **No auth** on the socket or the API.
- **Android was not run** on a device or an emulator. Only the iOS simulator was.
- **Mobile has unit tests for its logic** and no screen-level tests.
- **Mobile scroll smoothness was not measured** with a fast fling.

## The decisions that matter most

The full list is in [`docs/decisions.md`](docs/decisions.md). The short version:

- **Money is integers.** Prices are cents and share quantities are micro-shares. Floats exist only at the formatter and the chart library.
- **Live prices live outside React.** One store with listeners per symbol, read with `useSyncExternalStore`. A tick re-renders the cells showing that symbol and nothing else.
- **One socket, and only what is on screen subscribes.** Subscriptions are reference-counted and end when the row unmounts.
- **The server conflates.** One batched frame every 250 ms with a sequence number. On a gap or a reconnect the client resubscribes and refetches.
- **The connection is assumed to fail.** Jittered backoff, a heartbeat watchdog, and prices that dim while the status says Reconnecting.
- **The server pages the list and freezes its order,** so rows do not repeat or skip while prices move under the scroll.
- **The day's change has one base:** previous close, on every screen and in the server's sort.
- **The first paint is real data.** The web server prefetches and the client hydrates from it.

## Testing failure on purpose

The dev server exposes chaos controls so the unhappy paths can be seen, not imagined. The mobile Settings screen has switches for latency, failures, a paused feed and dropped connections.

```bash
curl -X POST localhost:4000/api/chaos -H 'content-type: application/json' -d '{"latencyMs":3000}'
curl -X POST localhost:4000/api/chaos -H 'content-type: application/json' -d '{"failureRate":1}'
curl -X POST localhost:4000/api/chaos -H 'content-type: application/json' -d '{"feedPaused":true}'
curl -X POST localhost:4000/api/chaos -H 'content-type: application/json' -d '{"dropRate":0.2}'
curl -X POST localhost:4000/api/chaos/drop
```

`dropRate` drops whole tick frames, which exercises the sequence-gap recovery.

## Tests

Vitest: 135 tests in the market server, 114 in core, 65 in web, 57 in mobile, 50 in tokens and 7 in translations. One Playwright run in its own CI job checks, against a production build, that prices tick, that the page says Reconnecting when the feed stalls and recovers, that Markets arrives server-rendered with prices, that search opens a stock by keyboard, that Home draws its chart, and that no page scrolls or takes focus by itself.

## What I would do next

- Deploy: web on Vercel, the market server on a host that keeps WebSockets open.
- Put it in front of five people who have never invested, then build the buy flow in [`docs/product.md`](docs/product.md), failure cases first.
- Run it on Android, measure a fast fling on mobile, and add screen-level tests there.
- A real exchange calendar, and a refetch when the session date changes.
- Move the frozen scroll order out of server memory.

## How AI was used

I worked with Claude Code throughout, under rules I set and checks I can point to: a formatter hook on every edit, a lint and typecheck gate when a turn ends, and QA and review agents that have no edit or write tools. The early slices were built one session at a time. From the scale work onwards the web and mobile halves of each feature were built in parallel by separate agents, against a core and server contract that was built and tested first. That went wrong in specific ways. [`docs/ai-workflow.md`](docs/ai-workflow.md) lists them, and what the review loop caught.
