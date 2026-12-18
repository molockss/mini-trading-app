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
ALWAYS_OPEN=0 pnpm dev                    # real US market hours: closed most of the UAE day
pnpm --filter @trading/mobile start       # Expo; press i, or scan the QR code in Expo Go
pnpm check                                # format, lint, typecheck, unit tests
pnpm test:e2e                             # Playwright; first run: pnpm --filter @trading/web exec playwright install chromium
```

The mobile app finds the market server on port 4000 of the machine running Expo, so the phone and that machine must be on the same network (Expo's tunnel mode will not reach it). To point it somewhere else, set `EXPO_PUBLIC_MARKET_API_URL` and `EXPO_PUBLIC_MARKET_WS_URL`.

Expo Go draws its own blue Tools button over the top corner of the app, where it covers the Settings gear (and Back in Arabic). Tap it and turn off "Tools button", or drag it aside; shake the device (Device > Shake in the simulator) to reopen that menu.

Ports are variables if 3000 or 4000 is taken: `PORT=4100 WEB_PORT=3100 NEXT_PUBLIC_MARKET_API_URL=http://localhost:4100 NEXT_PUBLIC_MARKET_WS_URL=ws://localhost:4100/ws pnpm dev`. Stop the first `pnpm dev` before starting a second.

## What is in the repo

| Path                              | What it is                                                                                          |
| --------------------------------- | --------------------------------------------------------------------------------------------------- |
| `apps/web`                        | Next.js App Router. Server-rendered first paint, then the socket takes over.                        |
| `apps/mobile`                     | Expo and Expo Router, runnable in Expo Go. Run on the iOS simulator only. Android has not been run. |
| `apps/market-server`              | Mock market: paginated REST for lists, search, history and session hours; a WebSocket for ticks.    |
| `packages/core`                   | Contracts, money maths, the socket client, stores, view logic and React hooks. Shared by both apps. |
| `packages/tokens`                 | Role-named colours, radii, type and motion. Web reads them as CSS variables, mobile as objects.     |
| `packages/translations`           | `messages/en.json` and `ar.json`, plus the typed translator both apps use.                          |
| `docs/product.md`                 | Who the app is for, what I left out, and the buy flow I designed and did not build.                 |
| `docs/decisions.md`               | Every decision, what it was chosen over, and why.                                                   |
| `docs/ai-workflow.md`, `.claude/` | How AI was used: rules, hooks, review agents, skills, and what went wrong.                          |

## Break it

`pnpm dev` starts the market server with failure controls on. Settings, on web and on the phone, opens with a short note and three things to try, and has a "Break it" section with switches for added latency, failed requests, a paused price feed and dropped connections. Pause the feed and watch a Reconnecting chip appear and prices dim, then switch it back. To reset everything from a terminal:

```bash
curl -X POST localhost:4000/api/chaos -H 'content-type: application/json' -d '{"latencyMs":0,"failureRate":0,"feedPaused":false,"dropRate":0}'
```

## Tests and CI

- **Vitest, 624 tests:** 194 in core, 162 in the market server, 117 in web, 94 in mobile, 50 in tokens, 7 in translations.
- **Playwright, 9 tests** in Chromium against a production build: live prices, a stalled feed and its recovery, the server-rendered first paint, keyboard search, a real-wheel scroll through a windowed list, security headers, and no page scrolling or taking focus by itself.
- **CI, two jobs** on every pull request and push to `main`: `pnpm check` then a production build of web, and the Playwright run.

## The decisions most worth reading

All 58 are in [`docs/decisions.md`](docs/decisions.md). If you read six:

- [009](docs/decisions.md#009-live-prices-live-outside-react) Live prices live outside React, so a tick re-renders one cell.
- [027](docs/decisions.md#027-ticks-are-conflated-into-one-batched-frame-per-250-ms-numbered-per-connection) The server sends one batched, numbered frame every 250 ms, and the client resyncs on a gap.
- [026](docs/decisions.md#026-the-server-pages-the-list-freezes-the-order-per-scroll-and-hands-out-an-opaque-cursor) The server pages the list and freezes its order, so rows do not repeat or skip while prices move.
- [035](docs/decisions.md#035-the-one-day-change-is-measured-from-the-previous-close-everywhere) The day's change has one base everywhere. It was a bug before it was a decision.
- [041](docs/decisions.md#041-a-closed-market-shows-the-last-session-and-the-1d-chart-is-the-session) A closed market shows the last session, because this user's market is closed most of the day.
- [052](docs/decisions.md#052-shared-logic-lives-in-core-an-app-keeps-only-what-depends-on-its-router-storage-or-renderer) What is shared in core and what is still in both apps, and why.

## Known limits, and what is not done

- **Android has not been run,** on a device or an emulator. Only the iOS simulator was.
- **Nothing is deployed.** It runs locally, and so do the performance numbers.
- **No real data.** Prices, history and the portfolio are simulated. Session hours are fixed at 14:30 to 21:00 UTC with no daylight saving or holidays, and the dirham line is a fixed peg.
- **No auth** on the socket or the API, and no buy or sell.
- **First-load JavaScript is 261 to 276 kB gzipped.** The notes say what is in it and what I would cut first.

The rest, with measurements, the rendering table and what I left out on purpose, is in [`docs/engineering-notes.md`](docs/engineering-notes.md).

## What I would cut

The new-investor preview (a Settings switch that empties Home) exists only because the demo account always has holdings; with real accounts it goes. The Settings page on web stayed only because that switch and the failure switches needed somewhere to live that is not a curl command.

## With another week

Deploy it, so error reporting has somewhere to report from. Put it in front of five people who have never invested, then build the buy flow in [`docs/product.md`](docs/product.md), failure cases first. Run it on Android and measure a fast fling.

## How AI was used

I worked with Claude Code throughout, under rules I set and checks I can point to: a formatter hook on every edit, a lint and typecheck gate when a turn ends, and QA and review agents whose job is to report. They have no edit tool but they do have a shell, so "read-only" is an instruction they follow, not a sandbox. The early slices were built one session at a time. From the scale work onwards the web and mobile halves of each feature were built in parallel by separate agents, against a core and server contract that was built and tested first. That went wrong in specific ways. [`docs/ai-workflow.md`](docs/ai-workflow.md) lists them, and what the review loops caught.
