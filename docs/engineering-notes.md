# Engineering notes

The README is the three-minute version. This page holds what was cut from it: the measurements, the things you would otherwise have to read the code to find, and the reasoning that did not fit. Nothing here is needed to run the app.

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

## The decisions in one line each

The full list is in [`docs/decisions.md`](docs/decisions.md). The short version:

- **Money is integers.** Prices are cents and share quantities are micro-shares. Floats exist only at the formatter and the chart library.
- **Live prices live outside React.** One store with listeners per symbol, read with `useSyncExternalStore`. A tick re-renders the cells showing that symbol and nothing else.
- **One socket, and only what is on screen subscribes.** Subscriptions are reference-counted and end when the row unmounts. The socket closes after 30 seconds hidden or in the background.
- **The server conflates.** One batched frame every 250 ms with a sequence number. On a gap or a reconnect the client resubscribes and refetches.
- **The connection is assumed to fail.** Jittered backoff, a heartbeat watchdog, and prices that go grey under a "Prices paused at" strip (decision 059).
- **The server pages the list and freezes its order,** so rows do not repeat or skip while prices move under the scroll.
- **The day's change has one base:** previous close, on every screen and in the server's sort. It rolls at the next open, so a closed market shows the last session's change.
- **The first paint is real data.** The web server prefetches and the client hydrates from it.

## What you would otherwise have to read the code to find

- **Requests are cancelled.** Every query passes TanStack Query's `AbortSignal` to `fetch` (`packages/core/src/queries.ts`, `api.ts`).
- **Search keeps the previous results while the next load,** ignores Enter during IME composition, and cannot show a slow answer to an older query (`packages/core/src/react/useStockSearch.ts`, `apps/web/components/search/StockSearch.tsx`, with tests).
- **The search box follows the ARIA combobox pattern:** `aria-activedescendant`, a listbox, arrow keys, Enter and Escape (`components/search/StockSearch.tsx`).
- **Windowed rows carry `aria-posinset` and `aria-setsize`,** and a focused row stays mounted when it scrolls out of the window (`components/list/WindowedRows.tsx`, `StockRow.tsx`).
- **Prices are never a live region.** A screen reader hears status messages only: connection, search results and toasts (`components/StaleStrip.tsx`).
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

The first-load JavaScript is 261 to 276 kB gzipped, and that is heavy for five screens. I opened a production build to see what is in it. About 134 kB is React DOM and the Next.js runtime. One 57 kB chunk is zod and TanStack Query together. About 12 kB is both message catalogues, English and Arabic, sent to every user whichever language they read. The first thing I would cut is zod in the browser: validate responses with `zod/mini` or a few hand-written guards on the client and keep the full schemas on the server and in tests. The second is to send only the active language.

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

## Running on other ports

If 3000 or 4000 is taken, every port is a variable:

```bash
PORT=4100 WEB_PORT=3100 \
NEXT_PUBLIC_MARKET_API_URL=http://localhost:4100 \
NEXT_PUBLIC_MARKET_WS_URL=ws://localhost:4100/ws \
pnpm dev
```

Next.js runs one dev server per checkout, so stop the first `pnpm dev` before starting a second. With nothing set, the web app falls back to `localhost:4000`; a malformed URL stops it at startup with a message naming the variable (`apps/web/lib/marketEnv.ts`). `pnpm dev` keeps prices ticking outside US market hours; `.env.example` lists the switches.

## Every failure switch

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

## What the tests cover

Vitest: 640 tests. 198 in core, 162 in the market server, 123 in web, 100 in mobile, 50 in tokens and 7 in translations. The web and mobile counts fell for a while when logic the two apps had each copied moved into core with its tests (decision 052).

Playwright: 9 tests in one spec, in Chromium, against a production build and a 600-stock market it starts itself. They check the security headers and that no page logs a CSP violation; that prices tick, that a "Prices paused at" strip appears on every page when the feed stalls and goes when it returns; that Markets arrives server-rendered with prices and leads into the list; that Home draws its chart and follows the period; that search opens a stock by keyboard and remembers it; the new-investor preview; that a long list scrolled with a real mouse wheel keeps at most 40 rows mounted and shows the right row; and, at 1280px and 375px, that no page scrolls or takes focus by itself.

CI runs two jobs on every pull request and on pushes to `main`: `pnpm check` (format, lint, typecheck, unit tests) followed by a production build of the web app, and the Playwright run, which uploads its traces if it fails.

## All the known limits

- **Session hours are fixed** at 14:30 to 21:00 UTC, Monday to Friday. No daylight saving, no holidays.
- **Under `pnpm dev` the market never closes,** so its charts include overnight and weekend points. Run `ALWAYS_OPEN=0 pnpm dev` outside 14:30 to 21:00 UTC, Monday to Friday, to see session-only charts and the closed state.
- **The scroll order is frozen as of page one** and held in server memory (the last 500 scrolls). A restart loses it; the client gets a 400 and restarts the list.
- **The portfolio chart is today's holdings at past prices.** The mock has no deposits or trades, so it is not an account history.
- **AED is a fixed peg** of 3.6725, not a live rate.
- **No auth** on the socket or the API.
- **Android was not run** on a device or an emulator. Only the iOS simulator was.
- **Mobile screen tests run on jsdom** with a stand-in for `react-native`. They test my screens and logic, not native rendering.
- **Mobile scroll smoothness was not measured** with a fast fling.
- **The "Prices paused" strip moves the page down** by its own height when it appears and back up when it goes (decision 059).
- **Jumping to the very bottom of the endless list** can shift the footer slightly when the next page arrives.
- **With the failure switches on, loading more can shift the footer.** Measured cumulative layout shift was 0.11 to 0.18 with half the requests failing.
- **A list goes back to page one when the market session changes,** at the open and at the close. Whoever was deep in a list at that minute loses their place.
- **On the phone, Home's "Previous close" label can sit on the line** when the chart has no clear spot for it.
- **1D axis labels follow data points, not round times,** so a label can read "4:02 AM".
- **`style-src` allows inline styles.** The script policy uses a nonce; styles do not (decision 045).

## With another week, in full

- Deploy: web on Vercel, the market server on a host that keeps WebSockets open. Then error reporting has somewhere to report from.
- Put it in front of five people who have never invested, then build the buy flow in [`docs/product.md`](docs/product.md), failure cases first.
- Run it on Android, and measure a fast fling on both phones.
- A real exchange calendar with daylight saving and holidays.
- Move the frozen scroll order out of server memory.
- A Safari project in the end-to-end run.
