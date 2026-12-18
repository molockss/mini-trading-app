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
pnpm --filter @trading/mobile start       # Expo; press i, or scan the QR code in Expo Go
pnpm check                                # format, lint, typecheck, unit tests
pnpm test:e2e                             # Playwright; first run: pnpm --filter @trading/web exec playwright install chromium
```

The mobile app finds the market server on port 4000 of the machine running Expo, so the phone and that machine must be on the same network (Expo's tunnel mode will not reach it). To point it somewhere else, set `EXPO_PUBLIC_MARKET_API_URL` and `EXPO_PUBLIC_MARKET_WS_URL`.

Expo Go draws its own blue Tools button over the top corner of the app, where it covers the Settings gear (and Back in Arabic). Tap it and turn off "Tools button", or drag it aside; shake the device (Device > Shake in the simulator) to reopen that menu.

If 3000 or 4000 is taken, every port is a variable:

```bash
PORT=4100 WEB_PORT=3100 \
NEXT_PUBLIC_MARKET_API_URL=http://localhost:4100 \
NEXT_PUBLIC_MARKET_WS_URL=ws://localhost:4100/ws \
pnpm dev
```

Next.js runs one dev server per checkout, so stop the first `pnpm dev` before starting a second. With nothing set, the web app falls back to `localhost:4000`; a malformed URL stops it at startup with a message naming the variable (`apps/web/lib/marketEnv.ts`). `pnpm dev` keeps prices ticking outside US market hours; `.env.example` lists the switches.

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

## Beyond the brief, and why

All of it is read-only. There is no buy or sell.

- **A portfolio Home.** Balance, a value chart and holdings, because "how am I doing?" is why people open an investing app (decision 037).
- **Markets as discovery.** Search, the watchlist, top movers and sectors come before the full list, because nobody browses 5,000 rows (decision 030).
- **Arabic and right-to-left.** The name is Arabic and the user is in the Gulf (decision 025).
- **Market hours and dirhams.** Open or closed with the next change in local time, and an AED equivalent under balances, because the US session falls in the Gulf evening and night (decisions 032 and 034).
- **Scale.** The brief says a team will keep building on this, so I ran it at 5,000 stocks and fixed what broke.

## What 5,000 stocks taught the design

At 20 stocks, one request for the list and a subscription per row worked. At 5,000 neither does. The server now pages, sorts, filters and searches, and only rows on screen subscribe. Measured on a laptop against the local mock with `pnpm dev:scale`:

- **Web:** scrolled to row 5,000, the list keeps 20 to 29 rows in the DOM and the same number of subscribed symbols.
- **Mobile:** rows subscribe only while their screen is focused. A list held 45 subscriptions, 6 with a stock page open on top of it, and 45 again after going back. The server cap is 500.
- **Server:** the Markets overview takes 6 ms, a sector page under 2 ms, a search about 4 ms, and page 40 of a sorted scroll 2.4 ms. A list page is about 21 KB uncompressed.
- **Reconnect:** with 60 pages loaded, the web list made 0 refetch requests. Rows on screen get a fresh price when they resubscribe.
- **Validation:** a 500-quote tick frame is about 24.5 KB and takes about 135 µs to parse and validate, against about 80 µs to parse alone. That is Node on a laptop, not a phone (`pnpm --filter @trading/market-server bench`).

## Known limits

- **Session hours are fixed** at 14:30 to 21:00 UTC, Monday to Friday. No daylight saving, no holidays.
- **Under `pnpm dev` the market never closes,** so its charts include overnight and weekend points. Run the server with `ALWAYS_OPEN=0` to see session-only charts and the closed state.
- **The scroll order is frozen as of page one** and held in server memory (the last 500 scrolls). A restart loses it; the client gets a 400 and restarts the list.
- **The portfolio chart is today's holdings at past prices.** The mock has no deposits or trades, so it is not an account history.
- **AED is a fixed peg** of 3.6725, not a live rate.
- **No auth** on the socket or the API.
- **Android was not run** on a device or an emulator. Only the iOS simulator was.
- **Mobile screen tests run on jsdom** with a stand-in for `react-native`. They test my screens and logic, not native rendering.
- **Mobile scroll smoothness was not measured** with a fast fling.
- **Jumping to the very bottom of the endless list** can shift the footer slightly when the next page arrives.
- **`marketSocket.ts` is 280 lines** and does reconnect, subscriptions and resync in one closure. It is the next file to split.
- **`style-src` allows inline styles.** The script policy uses a nonce; styles do not (decision 045).

## The decisions that matter most

The full list is in [`docs/decisions.md`](docs/decisions.md). The short version:

- **Money is integers.** Prices are cents and share quantities are micro-shares. Floats exist only at the formatter and the chart library.
- **Live prices live outside React.** One store with listeners per symbol, read with `useSyncExternalStore`. A tick re-renders the cells showing that symbol and nothing else.
- **One socket, and only what is on screen subscribes.** Subscriptions are reference-counted and end when the row unmounts. The socket closes after 30 seconds hidden or in the background.
- **The server conflates.** One batched frame every 250 ms with a sequence number. On a gap or a reconnect the client resubscribes and refetches.
- **The connection is assumed to fail.** Jittered backoff, a heartbeat watchdog, and prices that dim while a Reconnecting chip shows.
- **The server pages the list and freezes its order,** so rows do not repeat or skip while prices move under the scroll.
- **The day's change has one base:** previous close, on every screen and in the server's sort. It rolls at the next open, so a closed market shows the last session's change.
- **The first paint is real data.** The web server prefetches and the client hydrates from it.

## What you would otherwise have to read the code to find

- **Requests are cancelled.** Every query passes TanStack Query's `AbortSignal` to `fetch` (`packages/core/src/queries.ts`, `api.ts`).
- **Search keeps the previous results while the next load,** ignores Enter during IME composition, and cannot show a slow answer to an older query (`packages/core/src/react/useStockSearch.ts`, `apps/web/components/search/StockSearch.tsx`, with tests).
- **The search box follows the ARIA combobox pattern:** `aria-activedescendant`, a listbox, arrow keys, Enter and Escape (`components/search/StockSearch.tsx`).
- **Windowed rows carry `aria-posinset` and `aria-setsize`,** and a focused row stays mounted when it scrolls out of the window (`components/list/WindowedRows.tsx`, `StockRow.tsx`).
- **Prices are never a live region.** A screen reader hears status messages only: connection, search results and toasts (`components/ConnectionStatus.tsx`).
- **Reduced motion** switches off the price flash and transitions on web (`app/globals.css`) and the splash animation on mobile (`SplashIntro.tsx`).
- **zod at every boundary.** REST responses, socket frames in both directions, server query strings and the web environment (`packages/core/src/contracts.ts`, `api.ts`, `apps/web/lib/marketEnv.ts`).
- **Strict TypeScript,** including `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` (`packages/typescript-config/base.json`).
- **No retry on a 4xx,** on either app. A rejected request is not going to succeed the second time (`packages/core/src/queryRetry.ts`).
- **The period selector is a radiogroup** with roving focus, and its left and right arrows swap in Arabic (`components/PeriodSelector.tsx`).
- **Server-only modules are marked** with `server-only`, so importing one from a client component fails the build (`apps/web/lib/serverApi.ts`, `locale.ts`, `hydration.ts`).

## Rendering and performance

Every route is rendered on demand, on purpose. Each one reads the language cookie and shows prices that are seconds old, so there is nothing honest to prerender.

| Route              | Rendering | What the server sends                                | First-load JS, gzip |
| ------------------ | --------- | ---------------------------------------------------- | ------------------- |
| `/`                | dynamic   | portfolio, held stocks and their 1D history          | 275 kB              |
| `/markets`         | dynamic   | the market overview, hydrated into the query cache   | 274 kB              |
| `/markets/all`     | dynamic   | page one of the list for the preset in the URL       | 276 kB              |
| `/stocks/[symbol]` | dynamic   | the stock and the portfolio; a real 404 when unknown | 267 kB              |
| `/settings`        | dynamic   | language and the preview switch, from cookies        | 261 kB              |

The chart library loads on demand behind an error boundary (`components/LazyPriceChart.tsx`). The layout waits at most 800 ms for the market status and renders without it if the server is slow. `pnpm --filter @trading/web analyze` opens the bundle report.

Web vitals, measured locally and not field data (production build on localhost, 5,000 stocks, 1280 px, no throttling, M2 Pro laptop, median of 5 loads per route): LCP 28 ms on a stock page and about 345 ms on Home, Markets and the full list, INP 8 to 16 ms, CLS 0 to 0.016. The app reports them itself: `components/WebVitals.tsx` warns in the dev console when one is not "good" and posts to `NEXT_PUBLIC_VITALS_URL` when that is set.

## Left out on purpose

- **Partial prerendering and Cache Components.** The static shell would be the top bar. Everything under it depends on a cookie or a live price.
- **Storybook.** The states it would show (loading, empty, error, closed, reconnecting) are asserted in component tests, and there is no design team consuming a catalogue yet.
- **Sentry and OpenTelemetry.** Nothing is deployed to report from. The error boundaries log with the digest, and the vitals reporter has a URL to point at a collector.
- **A service worker.** An offline cache of prices would show stale numbers as if they were current. The app says Offline.
- **MSW.** The market server is the mock, and it shares the zod contract with the clients. The end-to-end run starts it as is.
- **A virtualisation library.** Rows are one fixed height, so windowing is one small hook (decision 028).
- **A binary socket protocol.** Conflation already caps a connection at four frames a second, and a full JSON frame validates in about 135 µs.

## What I would cut

- **The new-investor preview** (a switch in Settings that empties Home). It exists only because the demo account always has holdings, so the empty Home could not be seen any other way. With real accounts it goes.
- **The Settings page** on web. Language already has a toggle in the top bar. It stayed because the preview switch and the failure switches needed somewhere to live that is not a curl command.

## Testing failure on purpose

`pnpm dev` starts the market server with chaos controls, so the unhappy paths can be seen, not imagined. Settings, on web and on the phone, has switches for latency, failed requests, a paused feed and dropped connections. The same controls over HTTP, on the server's port (4000 unless you set `PORT`):

```bash
curl -X POST localhost:4000/api/chaos -H 'content-type: application/json' -d '{"latencyMs":3000}'
curl -X POST localhost:4000/api/chaos -H 'content-type: application/json' -d '{"failureRate":1}'
curl -X POST localhost:4000/api/chaos -H 'content-type: application/json' -d '{"feedPaused":true}'
curl -X POST localhost:4000/api/chaos -H 'content-type: application/json' -d '{"dropRate":0.2}'
curl -X POST localhost:4000/api/chaos/drop
curl -X POST localhost:4000/api/chaos -H 'content-type: application/json' -d '{"latencyMs":0,"failureRate":0,"feedPaused":false,"dropRate":0}'
```

`dropRate` drops whole tick frames, which exercises the sequence-gap recovery. The last line resets everything.

## Tests and CI

Vitest: 595 tests. 186 in core, 160 in the market server, 109 in web, 83 in mobile, 50 in tokens and 7 in translations. The web and mobile counts fell when logic the two apps had each copied moved into core with its tests (decision 052).

Playwright: 9 tests in one spec, in Chromium, against a production build and a 600-stock market it starts itself. They check the security headers and that no page logs a CSP violation; that prices tick, that a Reconnecting chip appears on every page when the feed stalls and goes when it returns; that Markets arrives server-rendered with prices and leads into the list; that Home draws its chart and follows the period; that search opens a stock by keyboard and remembers it; the new-investor preview; that a long list scrolled with a real mouse wheel keeps at most 40 rows mounted and shows the right row; and, at 1280px and 375px, that no page scrolls or takes focus by itself.

CI runs two jobs on every pull request and on pushes to `main`: `pnpm check` (format, lint, typecheck, unit tests) followed by a production build of the web app, and the Playwright run, which uploads its traces if it fails.

## With another week

- Deploy: web on Vercel, the market server on a host that keeps WebSockets open. Then error reporting has somewhere to report from.
- Put it in front of five people who have never invested, then build the buy flow in [`docs/product.md`](docs/product.md), failure cases first.
- Run it on Android, and measure a fast fling on both phones.
- A real exchange calendar with daylight saving and holidays.
- Move the frozen scroll order out of server memory.
- A Safari project in the end-to-end run.

## How AI was used

I worked with Claude Code throughout, under rules I set and checks I can point to: a formatter hook on every edit, a lint and typecheck gate when a turn ends, and QA and review agents whose job is to report. They have no edit tool but they do have a shell, so "read-only" is an instruction they follow, not a sandbox. The early slices were built one session at a time. From the scale work onwards the web and mobile halves of each feature were built in parallel by separate agents, against a core and server contract that was built and tested first. That went wrong in specific ways. [`docs/ai-workflow.md`](docs/ai-workflow.md) lists them, and what the review loops caught.
