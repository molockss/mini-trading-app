# Decisions

One entry per real decision, written when it is made. Format: what was chosen, why, what was rejected, and the question a reviewer is likely to ask.

## Start here

There are 60 entries. These carry the most weight:

- [009](#009-live-prices-live-outside-react) and [010](#010-one-socket-reference-counted-subscriptions): live prices live outside React, on one socket with reference-counted subscriptions.
- [026](#026-the-server-pages-the-list-freezes-the-order-per-scroll-and-hands-out-an-opaque-cursor) and [027](#027-ticks-are-conflated-into-one-batched-frame-per-250-ms-numbered-per-connection): the server pages the list with a frozen order, and sends ticks as one numbered frame every 250 ms.
- [035](#035-the-one-day-change-is-measured-from-the-previous-close-everywhere): the one-day change has one base everywhere. It was a bug first.
- [041](#041-a-closed-market-shows-the-last-session-and-the-1d-chart-is-the-session): what a closed market shows, which is what this user sees most of the day.
- [052](#052-shared-logic-lives-in-core-an-app-keeps-only-what-depends-on-its-router-storage-or-renderer): what is shared in core, what is still in both apps, and why shared hooks memoise by hand.
- [059](#059-stale-prices-get-a-strip-with-the-time-not-a-chip): what the app does when prices stop being live.

## 001: One monorepo, two UI apps, shared core

- **Chose:** pnpm workspaces + Turborepo with `apps/web`, `apps/mobile`, `apps/market-server` and shared `packages/core` and `packages/tokens`.
- **Why:** the role covers a React web app and a React Native app. The realtime logic (socket client, quote store, formatters, contracts) is written once and both shells consume it, so a fix lands on both platforms in one commit.
- **Rejected:** a single Expo codebase rendering to web (loses the server-rendered first paint and gives a weaker desktop experience); two separate repos (contracts drift).
- **Likely question:** "Isn't a monorepo overkill for three screens?" The mock server has to be its own process anyway, and the shared contract is what justifies the workspace.

## 002: ESLint + Prettier, not Biome

- **Chose:** ESLint flat config in a shared package, Prettier for formatting, zero warnings.
- **Why:** the web app runs the React Compiler, and the rules that flag code the compiler cannot optimise ship in `eslint-plugin-react-hooks`. Next and Expo both maintain official ESLint configs. The web app gets the hooks rules through Next's config. Mobile and the hooks in `packages/core/src/react` get `rules-of-hooks` and `exhaustive-deps` as errors from a shared `react-hooks` config, with no violations. That closed a gap this entry used to admit.
- **Rejected:** Biome. Its advantage is speed, which does not matter at this size.
- **Likely question:** "Would you ever pick Biome?" Yes, on a large repo where lint time hurts and the compiler rules are covered another way.

## 003: TypeScript pinned to 6.0

- **Chose:** TypeScript `~6.0.3`.
- **Why:** typescript-eslint and eslint-config-next declare support for `<6.1.0`. A linter that works matters more than the newest compiler.
- **Rejected:** TypeScript 7 with peer-dependency overrides.
- **Likely question:** "Why not latest?" Found by checking peer ranges before installing, not by hitting the error.

## 004: One React version, set by Expo

- **Chose:** React `19.3.0` pinned once in the pnpm catalog.
- **Why:** an Expo SDK pins an exact React version; Next accepts a range. Two React copies in one workspace break hooks in shared packages, so the stricter consumer sets the version.
- **Rejected:** letting each app resolve its own.
- **Likely question:** "What happens on the next Expo upgrade?" One line changes in the catalog and both apps move together.

## 005: The mobile app must run in Expo Go

- **Chose:** no libraries that need a custom native build. Plain `StyleSheet` with the shared tokens, AsyncStorage for the watchlist.
- **Why:** a reviewer should be able to scan a QR code and see live prices without Xcode or Android Studio.
- **Rejected:** Unistyles and MMKV, which I use in production apps but which need a dev build.
- **Likely question:** "Would you ship it this way?" No. In production I would use a dev build and MMKV; the storage sits behind an interface so that swap is one adapter.

## 006: AI builds sequentially, agents only verify (changed from the scale work onwards)

- **Chose:** one builder session working slice by slice; read-only agents for QA and review; a hook for the checks that must always run.
- **Why:** the slices depended on each other (server, then core, then web, then mobile), and parallel agents produce code faster than it can be reviewed.
- **Rejected:** a multi-agent swarm for the build.
- **What changed:** this held for the first slices. The logo directions and the mobile half of the Arabic work were the first exceptions. From the scale work onwards the web half and the mobile half of each feature were built in parallel by separate agents, against a core and server contract that was built and tested first, with one coordinating session reviewing and owning the shared code. The QA and review agents kept to reporting throughout: they have no Edit or Write tool, though they do have a shell. What that cost is in `docs/ai-workflow.md`.
- **Likely question:** "Where did AI help most and least?" See `docs/ai-workflow.md`.

## 007: ESLint pinned to 9

- **Chose:** ESLint `^9`, one version for the workspace.
- **Why:** `eslint-config-next` pulls in `eslint-plugin-react`, which does not declare support for ESLint 10 yet. Same reasoning as the TypeScript pin: the linter has to actually run.
- **Rejected:** ESLint 10 with a peer-dependency override.
- **Likely question:** "Did the compiler rules earn their place?" Yes. They flagged a ref read during render in the chart tooltip on the first lint run.

## 008: Prices are integer minor units end to end

- **Chose:** every price in the contract, the socket and the stores is an integer number of cents. Conversion to a decimal happens in three places, all at the display edge: `Intl.NumberFormat`, the hand-written compact formatter in `money.ts`, and the chart library.
- **Why:** float arithmetic on money drifts, and change calculations (`price - previousClose`) must be exact. Percent change is carried as integer basis points.
- **Rejected:** decimal strings (safe but every consumer has to parse); floats (wrong).
- **Known limit:** prices are US dollars only. `money.ts` fixes the locale and currency, and the contract's `currency` field is always `USD`. Other trading currencies need a minor-unit exponent per currency (fils are thousandths in some Gulf currencies). Two things this entry used to list as missing now exist: fractional shares (033) and a dirham equivalent for display (034).
- **Likely question:** "The simulator uses floats." It does, internally, because it is simulating a random walk. Everything it emits is rounded to an integer before it leaves the server.

## 009: Live prices live outside React

- **Chose:** a small store keyed by symbol, read with `useSyncExternalStore`, fed by one shared socket. Ticks are buffered and flushed once per animation frame. TanStack Query holds request/response data only (history).
- **Why:** a context or a single query holding all prices re-renders every row on every tick. With per-symbol subscriptions only the row that moved renders, and a burst of ticks costs one render.
- **Rejected:** React Context (re-renders the tree); writing ticks into the query cache (re-renders every list consumer); Redux (works, but adds a dependency for one map and a subscribe function).
- **Likely question:** "How would this fit a Redux codebase?" The socket and store are framework-agnostic. I would keep the store and expose it through a selector hook, or dispatch batched ticks into a slice with a memoised per-symbol selector.

## 010: One socket, reference-counted subscriptions

- **Chose:** the client opens a single connection, counts subscribers per symbol, and reconciles what the server knows in a microtask.
- **Why:** the list subscribes to every visible symbol and the detail page to one. On navigation one unmounts and the other mounts in the same commit; batching the diff means a symbol released and re-acquired in the same tick sends nothing.
- **Rejected:** a socket per component; subscribing to everything always.
- **Likely question:** "What happens on reconnect?" The acknowledged set is cleared on open and the full desired set is sent again, so resubscription needs no special case. The server replies to a subscribe with the current price, so the client is correct immediately.

## 011: Reconnect with jittered backoff and a heartbeat watchdog

- **Chose:** exponential backoff with full jitter (500 ms base, capped at 15 s), reset on the first heartbeat after a reconnect (see 019; an open socket alone does not prove the feed is alive). The server sends a heartbeat every 5 seconds. After 12.5 seconds with no frame of any kind the client abandons the socket and reconnects.
- **Why 12.5 seconds:** it is two and a half heartbeat intervals. One late or lost heartbeat is normal on a phone network and should not show as an outage. Two in a row, plus half an interval of slack for timer drift, is a dead connection. A test pins this: a beat that arrives late keeps the connection, and two missed beats drop it.
- **Why:** jitter stops every client reconnecting at the same instant after an outage. The watchdog catches connections that are open but dead, which the browser can take minutes to report.
- **Rejected:** a separate "stale" status. It lasted a few milliseconds before becoming "reconnecting", so it was removed rather than shown.
- **What the user sees in each state:**

| State                                                  | Web                                                                                                                               | Mobile                    |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `live`                                                 | No connection chip. Prices at full strength.                                                                                      | The same.                 |
| `connecting` (first attempt)                           | Nothing extra. The page already has server-rendered prices.                                                                       | A grey "Connecting" chip. |
| `reconnecting` (silence, a drop, or backing off)       | A strip under the header: "Prices paused at 8:51 PM", then "Reconnecting…". Prices, sparklines and charts go grey (decision 059). | The same.                 |
| `idle` (nothing subscribed, or closed after 30 s away) | No chip. Prices are the last snapshot.                                                                                            | The same.                 |
| Browser reports no network (web only)                  | Once prices are paused, the strip's second line reads "No internet connection".                                                   | Not detected separately.  |

- **Likely question:** "What about a backgrounded tab?" After 30 seconds hidden the socket is closed on purpose (044). Returning to the tab, or coming back online, calls `retryNow`, which skips the backoff wait.

## 012: The first paint is server-rendered, then the socket takes over

- **Chose:** the list and detail pages fetch a REST snapshot in a Server Component and pass it down. The client hook returns whichever of the snapshot and the live store is newer.
- **Why:** real prices are in the HTML, so there is no loading flash and no layout shift when ticks start. Comparing timestamps avoids showing an old store value after navigating back.
- **Rejected:** client-only fetching (blank first paint); seeding the store during render (state mutation in render).
- **Later:** Markets, the list screen and the Home chart now get their first paint by prefetching into the query cache on the server and hydrating it on the client (036). The rule for live prices is unchanged: the newer of snapshot and tick wins.
- **Likely question:** "Why Next.js for a live-data app?" This is the reason. If the first paint did not matter, a client-only SPA would be simpler.

## 013: A real 404 over an instant skeleton on the detail route

- **Chose:** the detail route has no `loading.tsx`, so `notFound()` resolves before any bytes are sent and an unknown symbol returns HTTP 404.
- **Why:** with a loading boundary the response starts streaming with a 200 and the "not found" UI arrives later: a soft 404. The list route keeps its skeleton in a route group so it does not wrap the detail page.
- **Rejected:** a skeleton on both routes.
- **Likely question:** "What did that cost?" Navigation to a stock waits for the server (tens of milliseconds locally) instead of showing a skeleton immediately.

## 014: The watchlist sits behind a storage interface

- **Chose:** `core` owns the watchlist store and defines `WatchlistStorage` (`read`, `write`, optional `subscribe`). Web supplies a `localStorage` adapter with the `storage` event for cross-tab sync. Updates are optimistic and roll back if the write fails.
- **Why:** the same store works on mobile with a different adapter, and a real backend later is a third adapter. The server snapshot is always empty, so stored state cannot cause a hydration mismatch.
- **Rejected:** a server-side watchlist for the mock (needs identity, adds nothing to the brief).
- **Likely question:** "Why async for localStorage?" Because the interface has to fit AsyncStorage and a network API as well.

## 015: Tokens are TypeScript; web gets CSS variables generated from them

- **Chose:** `packages/tokens` exports role-named colours for light and dark as plain objects. The web layout injects them as CSS variables; Tailwind maps utility names to those variables and its default palette is switched off. A unit test checks WCAG AA contrast for every text pair in both themes.
- **Why:** one source for web and React Native, and nobody can reach for `text-red-500`. Names describe a role (`negative`, `textWeak`), never a colour.
- **Rejected:** colour-named tokens; a Tailwind-only theme that mobile cannot read.
- **Likely question:** "Where is the duplication?" The token names are listed once more in `globals.css` to map them to utilities. Colours, radii and animation durations arrive as CSS variables generated from the package. Two exceptions are written by hand in both apps and should move into tokens: the tinted backgrounds of the ticker tiles, and one shadow.

## 016: The mock market is a pure function of a seed and a clock

- **Chose:** five years of daily closes are generated backwards from today's price with a seeded random walk; intraday paths are filled in with seeded midpoint displacement between those closes; live ticks continue the walk forward with mild mean reversion.
- **Why:** every period is consistent with every other (the 1W chart passes through the same points as the 1D chart), every chart ends on the live price, and tests can assert exact output.
- **Rejected:** independent random data per period (charts disagree with each other and with the live price); static fixture files.
- **Likely question:** "Is it realistic?" Enough to exercise the UI. It has session hours now (032), and with `ALWAYS_OPEN=0` charts hold session points only (041). There are no halts or corporate actions. The footer says "Simulated prices and a demo portfolio". An earlier "Simulated market" chip was removed when the status chips were cut to one (050).

## 017: The brand is Numo, and the home page leads with the market, not a table

- **Chose:** the app is Numo (نمّو, "growth"), with an evergreen and lime identity, a display typeface that covers Latin and Arabic, a hero that states what the market is doing and shows the biggest movers, and a stable colour per stock tile.
- **Why:** the first version was a correct table with no point of view. I reviewed it, called it boring, and asked for a second pass. The hero answers "what is happening right now" before the user scans twenty rows, and it is driven by the same live store as the list.
- **Rejected:** real company logos (licensing, and a network dependency for a mock); full Arabic localisation in this timebox (superseded by 025: the interface now ships in Arabic and English).
- **Likely question:** "How does the hero stay live without re-rendering on every tick?" Superseded by 023: the hero is now a portfolio balance, and `usePortfolio` uses the same idea (a primitive snapshot, here one integer).

## 018: A live tick moves the last point of the chart; new bars come from the server

- **Chose:** the socket price updates the final point in place. The 1D history is refetched every minute and brings real bars with it.
- **Why:** the first version appended a point per tick. The chart library spaces bars by index, so after a few minutes the day had scrolled away and the chart showed only the last few minutes. A cold review caught it by reading the library source; I had only looked at the chart for a few seconds at a time.
- **Rejected:** appending and re-fitting on every tick (the day would compress as second-spaced points pile up); building bars on the client (two sources of truth for history).
- **Likely question:** "What happens to the chart after an outage?" Nothing special: the next refetch replaces the series, so there is no straight line across the gap.

## 019: What the cold review changed

A read-only reviewer with no knowledge of the design found twelve bugs after the first web slice. The ones that changed a decision:

- **Dead peers (011):** the watchdog used to call `close()` and wait for the browser to report it, which can take a minute on a dead network. It now abandons the socket and schedules the reconnect itself. The same timer covers a connection attempt that never opens. Verified by freezing the server process: `Live` became `Reconnecting` at 12.5 seconds.
- **Backoff (011):** the retry counter used to reset on open, so a server that accepts and immediately drops was retried at full speed. It now resets on the first heartbeat.
- **Watchlist (014):** rollback restored a snapshot, so two overlapping toggles could erase each other. Toggles now wait for hydration, writes are serialised, and a failed write reverses only its own change.
- **Money (008):** the chart tooltip converted a float back to cents inline. The conversion now lives beside `toDecimal` in `money.ts`, so the chart boundary is still the only place floats exist.
- **Known and left:** after 30 days of uptime the mock's long-range history has a gap, because live samples are kept for 30 days. It is a mock, and the fix (resampling live data into daily anchors) is not worth the code.

## 020: The mobile app is plain React Native on the shared core

- **Chose:** Expo Router, `StyleSheet` with the shared tokens, AsyncStorage for the watchlist, and a chart drawn with `react-native-svg`. No native modules outside Expo Go.
- **Why:** a reviewer can scan a QR code and run it. Everything that is hard (socket, stores, money, contracts) is imported from `packages/core` unchanged; the mobile app is screens and a storage adapter.
- **Rejected:** a native chart library and MMKV (both need a custom build); sharing UI components between web and mobile (the two platforms share logic and tokens, not markup).
- **Runtime:** the New Architecture is always on from Expo SDK 55 and Hermes is the default engine. `app.json` sets neither, so the app runs on both without opting in.
- **Likely question:** "What did sharing the core cost?" One real thing: React Native's JavaScript engine has no compact number formatting, so "96.9M" came out as "96,862,297". Compact formatting is now written by hand in `money.ts` so both platforms print the same string.

## 021: What the QA pass changed, and what it did not

The QA agent drove the running app and failed the gate with two blockers and eight smaller findings. Fixed: the stored theme is re-applied on the client (it was lost on the 404 page), sparklines stay on phone widths, the status chip no longer says Live after a silent drop until a heartbeat proves it, duplicate and unknown watchlist entries are ignored, compact numbers no longer print "1000K", links and period switches show a pending cue, and the chart library's logo link is replaced by a text credit that is not a hidden tab stop.

Left on purpose:

- **Keyboard undo.** The Undo button in the toast is far down the tab order. Pressing the star again is the keyboard undo and it is one key away, so the toast stays a pointer convenience.
- **No skeleton on the detail route.** Decision 013 trades it for a real 404. A pending bar on the link that was pressed covers the wait.
- **Long company names truncate on phones.** The alternative was dropping the sparkline, which QA rightly rejected.

## 022: The mark is the letter ن, and the splash is one colour, one mark, one line

- **Chose:** the first letter of نمّو drawn as a wide bowl whose right arm climbs higher than the left, with a lime diamond as its dot. The splash is flat evergreen with the mark and the line "Wealth grows here." (Arabic: "هنا تنمو الثروة", chosen by device language). The paths live in `packages/tokens/src/brand.ts`, so web, mobile and the icon files draw the same shape.
- **Why:** three directions were generated with AI agents (Arabic letterform, Latin N monogram, abstract growth bars) and each was then critiqued against the other two. Two of three ranked the letterform first, including a rival: it is the only one that could not belong to another trading app. The same critics said it read as a "U", so the bowl was widened and the right arm raised, as the letter is actually written.
- **Rejected:** the N monogram (a crowded genre, and Latin-only for a brand with an Arabic name); ascending bars (reads as a signal-strength icon at small sizes); gradients, glows or illustration on the splash. Shipped fintech apps (Chime, Zopa, Coinbase, Binance) use a flat field and a single mark, and so does this.
- **Likely question:** "Did you check it against existing marks?" Only from memory. The closest silhouette named was Udemy's. A real launch would need a trademark search.

## 023: The home header is a portfolio balance, not a sentence about the market

- **Partly superseded by 037:** the top movers left Home for Markets, and the change line now follows the chart's period.
- **Chose:** the header shows a portfolio value, today's change and the all-time return, then the top movers. Holdings come from `GET /api/portfolio` on the mock server (a fixed demo account of five positions). The value is recomputed from live prices in `usePortfolio`.
- **Why:** the earlier header read "Most of the market is falling". It looked amateur, and no shipped investing app opens that way. Wealthsimple, Revolut, Fidelity and Quicken all lead with a quiet label, one large balance and a small coloured change line. This supersedes the header described in 017.
- **Rejected:** hard-coding a balance in the client (it would not move with prices, and the brief asks for a backend that behaves like the real thing); a portfolio screen with buy and sell (outside the brief).
- **Likely question:** "Does the balance re-render the page on every tick?" No. The hook asks the socket only for the held symbols, and its snapshot is one integer, the value in cents, so React re-renders the header only when that number changes.

## 024: Home is "your money", Markets is the full list, and a held stock shows your position

- **Partly superseded:** Markets is now a discovery screen with the full list one tap behind it (030). Home has no movers and does have a portfolio value chart, which this entry rejected (037). Holdings can be fractional (033). The position card is unchanged.
- **Chose:** Home shows the balance, your holdings (shares, position value, today's change) and the top movers. The full list with search and the watchlist filter moved to Markets (`/markets` on web, its own tab on mobile, which gained search). A stock you hold shows a "Your position" card: value, shares, average cost, today's return and total return, all computed from the live price by `positionOf`.
- **Why:** I had only used design references for single screens. Reviewing the journeys end to end (Revolut, N26, Lightyear, Questrade, Fidelity) showed two gaps: a balance with nothing under it to explain it, and a detail page that looked the same whether or not you held the stock.
- **Rejected:** buy and sell (every reference has them, but the brief is list, detail and watchlist, and a fake order flow is surface without substance); a portfolio value chart (it would need invented account history).
- **Likely question:** "Isn't the portfolio outside the brief?" Yes, and it is read-only for that reason. The three required features are unchanged; the portfolio is one endpoint, one pure module with tests, and one hook on top of the same live price store.

## 025: One translations folder for both apps; the page mirrors, the numbers and charts do not

- **Chose:** `packages/translations/messages/en.json` and `ar.json`, read by web and mobile through one typed `t(key, values)`. The key type is derived from the English file, so a missing or misspelt key fails typecheck, and a test checks both files have the same keys and placeholders. On web the language lives in a cookie and the server renders `<html lang dir>`, so there is no flash and it works without JavaScript. On mobile it follows the device language until the user picks one in Settings.
- **What does not mirror:** prices, percentages, charts, sparklines and range bars stay left-to-right with Latin digits in Arabic, as Gulf trading apps show them. Values inserted into Arabic sentences are wrapped in Unicode isolates, otherwise "$211.55" renders as "211.55$".
- **Rejected:** a translation library per app (two catalogues to keep in step for about a hundred strings); locale in the URL path on web (right for public, indexed pages, but this is an app behind a login, and it would double every route); `I18nManager.forceRTL` on mobile (needs an app restart and is unreliable in Expo Go; setting `direction` on the root view mirrors the tree at once).
- **Not translated:** company names and tickers come from the API in English. A real backend would send localised names. The "About" text was English-only when this was written; the API now sends it in both languages (`about.en`, `about.ar`) and each app shows the one for the current locale.
- **Likely question:** "How do you handle Arabic plurals?" I avoid them: Arabic has six plural forms, and I did not check `Intl.PluralRules` on Hermes, so counts are written as "label: number" ("عدد الأسهم: 30").

## 026: The server pages the list, freezes the order per scroll, and hands out an opaque cursor

- **Chose:** `GET /api/stocks` returns 50 rows (100 at most), a `total` and a `nextCursor`. It sorts (`sort=marketCap|gain|drop|active|name`), filters by `sector`, searches with `q`, and answers `?symbols=` for a known set. On page one the server ranks the whole filtered list once and keeps that order under a random id; the cursor is that id plus an offset. It keeps the last 500 orders, and only for requests that will be paged: a typeahead search stores nothing (043). An unknown or expired cursor answers 400 and the client restarts the list.
- **Why:** at 5,000 stocks one response is too big, and sorting by gain on the client needs every row. The order has to be frozen because prices move while the user scrolls: with a live sort, a stock that climbs between page 3 and page 4 appears twice or not at all.
- **Rejected:** offset pagination over a live sort (repeats and skips); keyset pagination on the sort value (the value itself changes between requests, so the key is not stable); sending the whole list and sorting on the client (what the first version did with 20 stocks).
- **Likely question:** "What does the frozen order cost?" Two things. A row deep in the scroll can be out of place by the time you reach it, although its price is live. And the order lives in server memory, so a restart or a second server instance loses it. With real infrastructure I would put the snapshot in a shared cache with a time limit, or sort on a key that is recomputed on a schedule.

## 027: Ticks are conflated into one batched frame per 250 ms, numbered per connection

- **Chose:** the simulator steps every 100 ms and marks the symbols whose price in cents changed. Every 250 ms each connection gets one `ticks` frame with the latest quote for each subscribed symbol that moved, and a `seq` that goes up by one. Heartbeats carry the last `seq`. If the client sees a gap, on a tick or on a heartbeat, it resubscribes (the server answers a subscribe with the current price) and tells the app to refetch, at most once every 2 seconds. Errors are typed frames (`bad_message`, `unknown_symbol`, `too_many_symbols`), a connection may hold 500 subscriptions (042 covers what happens at the cap), an inbound frame over 16 KiB is refused, a connection that misses two pings is terminated, and a connection with more than 1 MB buffered is skipped for that flush and sent the latest price on the next.
- **Why:** nobody reads a price that changes ten times a second, and one message per tick per symbol does not survive a large list or a slow phone. Conflation loses nothing a person can see, because only the latest price matters. The sequence number replaces the old known limit "the client cannot tell how many ticks it missed".
- **Rejected:** one message per tick (the first version); replaying missed ticks from a server-side log (a price feed only needs the latest value, so a resync is cheaper and simpler than a replay); disconnecting slow clients (they would reconnect and be slow again).
- **Likely question:** "How do you know the gap path works?" The chaos control `dropRate` drops whole frames after the number is taken, and the socket tests cover a gap on a tick, a gap seen on a heartbeat, and the resync throttle.

## 028: The web list is windowed by hand; mobile tunes FlatList

- **Chose:** on web, `useWindowRange` (under 50 lines) measures the row height, works out which rows are near the viewport plus 6 either side, and the list renders only those between top and bottom padding. The page itself scrolls, not an inner box. On mobile the list is a `FlatList` with a fixed row height through `getItemLayout`, 12 rows per render batch, a window of 7 screens, and the next page requested 2 screens before the end.
- **Why:** every row is the same height, so windowing is arithmetic. Scrolling the page keeps the browser's own scroll restoration and mobile address-bar behaviour. Find-on-page is a cost, not a benefit: it only sees the rows that are rendered, like any windowed list, and search is the way to find a stock. The first 20 rows are in the server HTML before any measurement happens.
- **Rejected:** a windowing library on web (TanStack Virtual would work; for fixed-height rows in a window scroll it is a dependency in place of one small hook, and I would reach for it the day rows vary in height); FlashList on mobile (it ships in Expo Go, so nothing blocks it; with fixed 68pt rows, `getItemLayout` and one subscription per visible row, FlatList met the numbers above, and I would move to FlashList when rows vary in height or the measured frame rate drops); rendering every loaded row (fine at 20, thousands of DOM nodes and subscriptions at 5,000).
- **Likely question:** "Did you measure it?" On a laptop against the local mock at 5,000 stocks: the web list holds 20 to 29 rows in the DOM when scrolled to row 5,000. Mobile mounts about 34 rows at rest and about 78 after two pages. Unit tests cover the window arithmetic and the focused row, and the end-to-end run scrolls a 600-stock list with a real mouse wheel and checks that at most 40 rows are mounted and the right one is on screen. I did not measure a fast fling on mobile, and that is listed under known limits.

## 029: Only rows on screen subscribe, and a deep list is not refetched in bulk

- **Chose:** a row calls `useLivePrice` and so holds its subscription only while it is mounted. Windowing (028) decides what is mounted, so the subscribed set follows the viewport. On mobile a mounted row also has to be on the focused screen (042). On reconnect, focus or resync, a list with more than 4 pages loaded is left alone; shallower queries are refetched.
- **Why:** subscribing the whole list is what broke first at scale, and the server caps a connection at 500 symbols anyway. The refetch rule follows from the same idea: TanStack Query refetches every loaded page of an infinite query, so 60 pages meant 60 requests after every reconnect, for rows nobody is looking at. The rows on screen resubscribe and the server sends each one its current price.
- **Rejected:** one subscription for the whole list (what the first version did); a "subscribe to all" channel on the server (pushes the cost to every client); refetching everything on reconnect (correct and wasteful).
- **Likely question:** "What is stale after a reconnect on a deep list?" The sparkline and market cap of rows in a list more than four pages deep, until the list is reloaded or its sort or filter changes. Prices are not. Measured: with 60 pages loaded, the web list made 0 refetch requests after a reconnect. On mobile, before rows were gated on screen focus, subscriptions peaked at 117 with several lists stacked; after, a list holds 45 and a stock page on top of it 6 (042).

## 030: Markets is a discovery screen, and one list screen serves every preset

- **Chose:** Markets opens on search with recent searches, a watchlist preview, top movers (Gainers, Losers, Most active), sector chips and a single "All stocks" row. Each of those links to one list screen that reads its preset from the URL: `/markets/all?sector=&sort=&q=&view=watchlist` on web, `stocks/list` with the same params on mobile. The old `/markets?view=watchlist` redirects.
- **Why:** with 20 stocks the list was the screen. With 5,000 it is a database, and nobody scrolls a database. Shipped investing apps open on search and a few short ranked sections and keep the full list behind a category or a sort. One list screen means one place for paging, windowing, the empty state and the error state.
- **Rejected:** keeping the full list as the Markets landing page with filters on top; a separate screen per entry point (a sector page, a gainers page, a search results page), which is four copies of the same list logic; tabs inside the list for each preset (hides the URL, so a filtered list cannot be linked or restored).
- **Likely question:** "Why is the watchlist on Markets too?" On web there is no Watchlist item in the navigation, and an empty watchlist used to be reachable only by URL. The review caught that. The preview shows suggestions when the list is empty, on both apps. Mobile also keeps its Watchlist tab.

## 031: Search is ranked on the server

- **Chose:** `q` matches ticker or name and returns results in four bands: the exact ticker; then a ticker or name that starts with the query; then a later word in the name that starts with it; then any substring. Inside a band the larger company comes first. The clients debounce typing, show the first 20, and link to the list screen for the rest.
- **Why:** the client cannot rank what it has not loaded. And the first version of the ranking was wrong in a way a user notices at once: typing "ap" put small companies whose ticker starts with AP above Apple. A ticker prefix and a name prefix now share one band, ordered by market cap.
- **Rejected:** filtering the loaded pages on the client (misses everything not yet scrolled to); a substring match in market-cap order (typing a full ticker can bury the exact match under larger companies that contain it); a fuzzy matcher in the ranking itself (it needs tuning against real queries I do not have; a zero-result search now offers one "Did you mean" instead, 043).
- **Likely question:** "How would this change with a real backend?" The ranking would move into the search service, and the bands are the spec for it. `ranking.test.ts` holds the cases, including "ap".

## 032: The market has a session, computed on the server and shown in local time

- **Chose:** `GET /api/market` returns `status`, `opensAt`, `closesAt`, `sessionDate` and `simulated`. Hours are fixed at 14:30 to 21:00 UTC, Monday to Friday. Outside them the simulator does not step, so prices hold at the close. Each app shows one chip, "Market open · closes 1:00 AM" or "Market closed · opens 6:30 PM", with the time in the device's zone and the weekday added when the open is not today. Tapping it opens a popover (web) or sheet (mobile) with the hours and a countdown. `ALWAYS_OPEN=1`, which `pnpm dev` sets, keeps prices moving outside hours and marks the session `simulated`, and the popover says so.
- **Why:** for someone in the Gulf the US market is closed for most of the day. An app that looks live at noon in Dubai is showing a number that has not changed since 1 a.m. Sending instants and formatting them on the device means the server never needs to know where the user is. The chip leads with the clock time because "opens 6:30 PM" is something a person can plan around; the countdown is one tap away.
- **Rejected:** computing the session on the client from its own clock (every client would need the calendar, and a wrong device clock would give a wrong answer); a real exchange calendar (correct, and a dependency plus a data source for a mock); leaving the mock always open (the first version).
- **Changed since first written:** the previous close used to roll at the close, which zeroed every change for the whole closed period. It now rolls at the next open (041). The clients refetch when the session changes (`useRefetchOnSessionChange`), which this entry used to list as missing.
- **Likely question:** "What is wrong with it?" No daylight saving, so it is an hour out for part of the year. No holidays or half days. Both are in the README's known limits.

## 033: Share quantities are integer micro-shares

- **Chose:** a holding's `quantity` is an integer number of millionths of a share. `positionValue` multiplies the whole shares and the fraction separately and rounds half up to the cent; `formatQuantity` prints "2.5" or "0.0341". The demo account holds 30, 2.5, 40, 50 and 0.0341 shares.
- **Why:** the buy flow I designed buys by amount, and $200 of a $255 stock is a fraction of a share. A float quantity would put float arithmetic back into money, which 008 exists to prevent. Splitting the multiplication keeps large positions inside the safe integer range.
- **Rejected:** whole shares only (what 008 shipped with); a float quantity; a decimal library (one multiply and one divide do not need one).
- **Likely question:** "Why a million?" Six decimal places is enough to express a few dollars of an expensive share, and it keeps the arithmetic in safe integers. The constant is `MICRO_SHARES` in the contract, so it is one place to change.

## 034: A dirham equivalent at the fixed peg, for display only

- **Chose:** `usdToAed` multiplies cents by 36,725 and divides by 10,000 in integers, and `formatAed` prints it. It appears under the portfolio balance and under the value of a position, prefixed "≈". Prices, changes and charts stay in dollars.
- **Why:** the user earns and thinks in dirhams, and a balance in a foreign currency is harder to feel. The dirham is pegged to the dollar at 3.6725, so a constant is honest for an approximation in a way it would not be for a floating currency.
- **Rejected:** a live FX rate (a second feed and its own failure states, for a number that does not move); converting every price on screen (the stock trades in dollars, and a converted price would not match any other source the user checks); a currency switch in Settings (doubles every money path for one line of text).
- **Likely question:** "Is that the rate the user would actually get?" No. A broker adds a spread on conversion. That is why it is marked approximate and never used in a calculation.

## 035: The one-day change is measured from the previous close, everywhere

- **Chose:** one base for "today": the previous close. The list row, the detail header on 1D, the position card, the portfolio's change, the 1D portfolio chart and the server's `gain` and `drop` sorts all use it. Longer periods use the first point of that period. The server rolls the previous close at each open, so through a closed market it is still the close before the last session (041).
- **Why:** this was a bug before it was a decision. The list showed +1.78% for a stock while its detail page showed −0.35%, because the list measured from the previous close and the detail page measured from the first point of the 1D chart, 24 hours earlier. Both were defensible and together they were wrong.
- **Rejected:** the first point of the 1D series as the base (disagrees with the list and with every other app); the session open (a third number, and not what "today's change" means on a quote page).
- **Likely question:** "Where is that enforced?" `stockDetailView` and `portfolioSeries` in core take the previous close as the 1D base and have tests for it, and there is a line in `.claude/rules/money.md` so a new screen does not pick its own base.

## 036: View logic lives in core, and web hydrates from a server-safe queries entry

- **Chose:** `stockDetailView` and `portfolioSeries` are pure functions in `packages/core` that turn a snapshot, a live quote and history into what the screen shows (price, base, change, chart points, which period is on screen). `useStockDetailView` and `usePortfolioSeries` wrap them. The recent-searches store sits beside the watchlist store behind the same kind of storage interface. `@trading/core/queries` exports the query definitions with no hooks in the module, so a Next.js Server Component can prefetch with them and the client hydrates the same cache keys.
- **Why:** the web and mobile detail screens had each grown their own copy of "which price, which base, which points", and they disagreed (035). One function with tests cannot disagree with itself. The queries entry exists because importing the hooks entry from a Server Component pulls client-only code into the server build.
- **Rejected:** sharing components between web and mobile (020 still holds: logic is shared, markup is not); passing server data down as props and seeding by hand (works for one query, and falls apart with an infinite query plus a filter key); marking the whole core package as client code.
- **Likely question:** "How do you stop the two entries drifting?" A test imports both and checks the queries entry is the same objects the hooks entry re-exports. The definitions now live in `src/queries.ts`, outside the `react` folder, so the file's place says what it is.

## 037: Home is the balance and a chart

- **Chose:** Home shows the portfolio value, the dirham equivalent, a change line that follows the selected period, a chart of portfolio value with the same period selector as the stock page, the all-time return beside "You put in", and the holdings. Top movers moved to Markets. With no holdings, Home shows one first-step card that points at Markets. The series comes from `portfolioSeries` in core: each holding's price history multiplied by the quantity held today, summed.
- **Why:** the earlier Home answered "how am I doing?" with one number and a list of movers that had nothing to do with the user's money. A chart over time answers it, and the change line now describes the period on screen. "You put in" sits next to the return because a percentage means little without the amount behind it. This supersedes the layout in 023 and the rejection of a chart in 024.
- **Rejected:** keeping movers on Home (they belong with discovery, 030); a chart from stored account history (the mock has no deposits or trades to build one from); an allocation donut (it answers "what do I hold", which the holdings list already does).
- **Likely question:** "Is that chart real?" It is what today's holdings would have been worth at past prices. It does not know when anything was bought, so it is a performance line for the current basket and not an account history. A real one needs transactions from the backend.

## 038: Terms on the stock page can be tapped for a one-sentence explanation

- **Chose:** Previous close, Market cap, Volume, Day range and 52-week range are buttons. Tapping one opens a popover on web or a sheet on mobile with one plain sentence, in English or Arabic.
- **Why:** the user is often investing for the first time. The page should not send them to a search engine to read its own labels.
- **Rejected:** a glossary screen (nobody leaves a stock page to read one); hover tooltips (no hover on a phone, and not reachable by keyboard without extra work); longer labels (they do not fit a stats grid at 320px).
- **Likely question:** "How would you know they help?" Count taps per term. A term that is tapped often needs rewriting on the page itself. That metric is in `docs/product.md`.

## 039: One Playwright end-to-end run, in its own CI job

- **Chose:** `pnpm test:e2e` builds the web app for production into `dist/e2e`, starts its own 600-stock market server with chaos enabled on separate ports, and runs one spec of nine tests in Chromium:
    1. Every page is sent with the content security policy and the other security headers, and no test logs a CSP violation.
    2. Prices on Markets move. When the feed is paused a "Prices paused at" strip appears and is still there after navigating to Home and back. When the feed resumes the strip goes and prices move again.
    3. The Markets HTML from the server already contains prices, a sector chip leads to the list screen, and changing the sort updates the URL.
    4. Home draws the portfolio chart and follows the period into the URL.
    5. Searching "AAPL" opens Apple by keyboard, and the search then lists it under Recent.
    6. The new-investor preview empties Home, keeps a starred stock across a reload, and restores Home when switched off.
    7. A long list scrolled with a real mouse wheel keeps at most 40 rows mounted, and the row under the pointer is the one the arithmetic says it should be.
    8. and 9. At 1280px and 375px, none of seven routes scrolls or takes focus by itself, at the top or from the middle of the page.
- **Why:** the unit and component tests cannot see the server render, the real socket, the response headers or a production build together. The scroll test is there because jsdom has no layout, so the windowing unit tests can only prove the arithmetic. The last pair exists because a list that restores scroll or focuses a field on mount is a bug users feel and tests rarely catch.
- **Rejected:** a broad end-to-end suite (slow, and most of it would repeat what the component tests already cover); running it inside `pnpm check` (a production build on every local check); cross-browser projects (worth adding for Safari, not done).
- **Likely question:** "What about mobile?" Nothing drives the app on a device. Mobile has screen-level tests that render Home, Markets search and the paged list on jsdom with a stand-in for `react-native`, and that is as far as it goes. Android has not been run at all.

## 040: What I chose not to build

- **Buy and sell.** It is where a mistake costs money. A pretend version shows nothing about confirmation, failure or a duplicate tap, so I designed the flow (`docs/product.md`) and stopped.
- **A halal label.** An obvious idea for this market, and a compliance claim. I have no screening data behind it, and an invented label is worse than none.
- **News, alerts and sign-in.** Each is a product of its own and none makes the three requested features better.
- **A "popular" list ranked by what other people hold.** There are no other people in a mock. The suggestions shown beside an empty watchlist are the most active stocks by volume.
- **An A to Z rail on the list.** It suits a contact list, where you know the name you want. Here search does that job, and "Name A–Z" is one of the sorts.
- **Likely question:** "Which of these first?" Buy, starting with its failure cases, after watching five new investors use what is here.

## 041: A closed market shows the last session, and the 1D chart is the session

- **Chose:** the previous close rolls at the next open, not at the close. While the market is closed, every price holds at the last close and every change, the movers and the `gain` and `drop` sorts still describe the session that just ended, labelled "at close". `sessionDate` stays on that session until the next one opens. With `ALWAYS_OPEN=0` the 1D chart starts at the last open and ends at the close, and no period draws a point from closed hours or a weekend. Long-range history reverts towards the mean so a 52-week range stays believable. The clients watch the session and refetch stocks, the overview and the portfolio when it changes.
- **Why:** the first version rolled the previous close at the bell. For the seventeen and a half hours the market is shut, which is most of this user's day, every stock showed 0.00% and Gainers and Losers were empty. The app looked broken exactly when most people open it. A review caught it.
- **Rejected:** rolling at the close (the bug); a separate "last session change" field beside a zeroed "today" (two numbers for one idea, and every screen would have to pick); hiding changes while closed (throws away the one thing worth reading after the bell).
- **Likely question:** "What does a 1D chart show at 10 a.m. in Dubai on a Monday?" Friday's session, ending on Friday's close, with the change labelled "at close". `pnpm dev` sets `ALWAYS_OPEN=1`, so to see this run `ALWAYS_OPEN=0 pnpm dev` outside 14:30 to 21:00 UTC.

## 042: The client stays under the subscription cap, and mobile rows subscribe only on the focused screen

- **Chose:** the socket client never asks for more than 500 symbols. Anything over is held back and sent as soon as others are released. If the server still refuses some, its `too_many_symbols` frame lists them and the client asks again later instead of believing it is subscribed. On mobile, `useLivePrice` takes an `enabled` flag and the lists pass their screen's focus into it, so a list under a pushed stock page holds no subscriptions.
- **Why:** the cap existed on the server and nothing on the client respected it. The old error frame did not say which symbols were refused, so the client marked them as subscribed and those rows stayed quiet until the next reconnect. On mobile the cause was structural: a stack keeps every screen under the top one mounted, so three lists deep meant three lists' worth of subscriptions for rows nobody could see.
- **Rejected:** raising the cap (moves the cliff); unmounting screens under the top one (loses scroll position and state on back); one subscription set per screen managed by hand (the reference counts already do this once rows stop subscribing).
- **Likely question:** "Did it change anything measurable?" Measured against the local mock: a list holds 45 subscriptions, 6 with a stock page open on top, and 45 again after going back. Before, stacked lists peaked at 117. A separate test checks that a tick re-renders the one row it belongs to.

## 043: Typeahead takes no server snapshot, and a search with no results may offer one correction

- **Chose:** the search box asks with `paged=0` and a limit of 20. The server ranks, returns the top 20 and the total, and stores no frozen order, because nobody scrolls a dropdown. "Show all results" opens the list screen, which pages as usual. When a search matches nothing, the response may carry a `suggestion`: the nearest company by edit distance on the ticker, the name or a word of the name, with one typo allowed for three or four letters and two from five. The apps show it as "Did you mean Microsoft?" and search for it on tap. Both apps debounce by 200 ms.
- **Why:** a typeahead search with more than one page of matches used to take one of the order slots, so a person typing a company name could push out someone else's scroll. And a new investor who types "micrsoft" and gets an empty box has been told nothing useful.
- **Rejected:** typo tolerance inside the ranking (it would mix near-misses into real matches and needs tuning against real queries); correcting silently (the user should see what was searched); a suggestion on every search (only an empty result needs one).
- **Likely question:** "Why does the first letter have to match?" It keeps the scan cheap. Without it a three-letter query is one edit away from a great many tickers, and the suggestion would be a guess.

## 044: The socket closes after 30 seconds hidden or in the background

- **Chose:** `createIdleCloser` in core. When the tab is hidden (web) or the app leaves the foreground (mobile) a 30-second timer starts. If it fires, the socket is closed cleanly and the status goes to idle. Coming back cancels the timer or, if the socket was closed, reconnects at once, resubscribes the same symbols and triggers one resync.
- **Why:** a tab left open behind others was holding a connection and receiving four frames a second for nobody. On a phone that is battery and data. Thirty seconds is long enough that switching apps to read a message does not cost a reconnect.
- **Rejected:** closing immediately on hide (a reconnect on every glance away); leaving it to the browser (a hidden tab still receives every frame); pausing the subscriptions and keeping the socket (the heartbeat and the watchdog would still run).
- **Likely question:** "What does the user see on return?" Prices from the last snapshot for a moment, then fresh ones. The first frame after a subscribe carries the current price, and the resync refetches whatever is shallow enough to refetch (029).

## 045: Security headers, and a content security policy with a per-request nonce

- **Chose:** `proxy.ts` builds a policy for each request with a fresh nonce: `default-src 'self'`, scripts from self plus the nonce, connections to self and the market server's origins only (plus the vitals collector when one is set), `frame-ancestors 'none'`, `object-src 'none'`. `next.config.ts` adds `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS in production, and removes `X-Powered-By`. The end-to-end run asserts the headers and fails if any page logs a CSP violation.
- **Why a nonce and not hashes:** Next.js writes inline scripts that carry the page's data, so their content differs on every request and cannot be hashed ahead of time. The one inline script I wrote, the theme boot that prevents a flash of the wrong theme, is constant, so it is allowed by its SHA-256 hash.
- **Why `style-src 'unsafe-inline'` remains:** a nonce covers `<style>` elements but not `style` attributes. The windowed list sets its padding and gap heights through one. The theme variables are also written in a `<style>` element that carries no nonce yet. Removing `'unsafe-inline'` means giving that element the nonce and moving each dynamic style attribute to a class or to a property set from script. That is listed as a limit, not hidden.
- **Rejected:** no CSP (the app renders company names and descriptions from an API); a static policy in `next.config.ts` with `'unsafe-inline'` for scripts (it would pass a scanner and stop nothing); `strict-dynamic` (not needed while every script is same-origin).
- **Likely question:** "What did the nonce cost?" Static rendering. A page with a per-request nonce cannot be prerendered. Every route here was dynamic already (047), so the cost was nothing.

## 046: Errors are caught at four levels, each with a way back

- **Chose:** a failed query shows an inline error with Retry where the data would have been. The chart sits in its own error boundary, so a chart failure leaves the price, the position and the statistics on screen. A stock page whose server fetch fails for any reason other than a 404 renders a designed error inside the normal page, with the back link still there. `app/error.tsx` catches a route that throws and logs it with its digest. `app/global-error.tsx` replaces the root layout if that fails, and reads the language cookie itself so it is still in the right language and direction.
- **Why:** the failure that is cheapest to design for is the one already contained. A chart library throwing should not take the live price down with it.
- **Rejected:** one boundary at the root (every failure becomes a blank page with a button); throwing from the stock page on a failed fetch (it lost the back link and the layout); retrying 4xx responses (a rejected request will be rejected again).
- **Likely question:** "How do you know they work?" The chart boundary and the lazy load have a component test. The inline error states are in the component tests and can be forced with the `failureRate` switch.

## 047: Every web route is rendered on demand

- **Chose:** no static pages and no partial prerendering. Each route reads the language cookie on the server, fetches current data, and sends HTML with real prices in it. The build output confirms it: every page route is marked dynamic.
- **Why:** there are three inputs to every page and none is known at build time: the language, the per-request nonce (045) and prices that are seconds old. A prerendered shell would hold the top bar and nothing else.
- **Rejected:** partial prerendering or Cache Components (the static part is too small to pay for the extra concepts); the language in the URL so pages could be static per locale (025 explains why it is a cookie); client-only rendering (012: the first paint would be empty).
- **Likely question:** "What would change your mind?" Public, indexable stock pages. Those want a cached shell, a locale in the path and a short revalidation window. This is an app, not a public site.

## 048: Observability is a web-vitals reporter and honest logs, and that is all

- **Chose:** `components/WebVitals.tsx` reports LCP, INP, CLS and the rest. In development it warns in the console when one is rated worse than "good". When `NEXT_PUBLIC_VITALS_URL` is set it posts each metric with the path by `sendBeacon`, and the CSP allows that origin. Route errors are logged with their digest. The market server counts connections and skipped flushes.
- **Why:** it is the part that costs nothing to carry and gives a number to argue with. Everything else needs a deployment to report from and an account to report to.
- **Rejected:** Sentry and OpenTelemetry now (nothing is deployed, so they would be configuration with no data behind it); a metrics endpoint of my own (a collector is somebody else's product).
- **Likely question:** "What would a team add first?" Error reporting with source maps and release tags. Then real-user vitals by route. Then three socket numbers that tell you whether the feed is healthy: reconnects per session, sequence gaps, and time spent in Reconnecting.

## 049: Text scales with Dynamic Type up to 1.4 times, then stops

- **Chose:** every text element on mobile goes through one `Text` component that sets `maxFontSizeMultiplier` to 1.4. List rows compute their height from the same capped scale, so `getItemLayout` stays exact.
- **Why:** a row holds a name, a sparkline, a price and a change on one line, and the list needs a known row height to window correctly. Without a cap the largest system sizes break both. Up to the cap the user's setting is respected.
- **Rejected:** ignoring the system setting (`allowFontScaling={false}`: simplest and hostile); no cap (broken rows at the largest sizes); a second, stacked row layout for large sizes (the right answer, and a second layout to design and test).
- **Likely question:** "Is 1.4 enough?" Not for everyone. Someone who needs the largest accessibility sizes gets less than they asked for. The stacked layout is the fix and it is not built.

## 050: One market chip, and a connection chip only when something is wrong

_The connection chip was later replaced by a strip, and the banner rejected below was adopted. See decision 059. The one market chip stands._

- **Chose:** each screen shows one chip for the session ("Market closed · opens 6:30 PM"). A connection chip appears beside it only when the connection is not live. The "Simulated market" chip is gone; the footer carries the disclaimer.
- **Why:** there used to be three chips in a row: simulated, market status and Live. A green "Live" beside "Market closed" contradicts itself to anyone who does not know one is about the socket. Healthy is the default and does not need a label. The chip that remains answers the question this user has: when does it open.
- **Rejected:** keeping "Live" as reassurance (it is noise when true and the Reconnecting chip is what matters when false); merging both into one chip (two different facts with different colours); a banner for connection loss (it moves the layout).
- **Likely question:** "How does someone know the prices are live?" They move, and they flash on change. When they are not live the chip says so and the prices dim.

## 051: Every frame is validated, because it is cheap enough to

- **Chose:** the socket client runs every incoming frame through the zod schema before any of it reaches the store. A frame that does not match is dropped.
- **Why it is affordable:** I measured it instead of assuming. The largest frame the server can send holds 500 quotes and is about 24.5 KB. `JSON.parse` alone takes about 80 µs and parse plus validation about 135 µs, the mean of 1,000 runs. That was Node on a laptop, not a phone. A phone will be slower and I have not measured by how much. At four frames a second there is a wide margin on the laptop number, and a real frame holds only the symbols on screen that moved.
- **Rejected:** trusting the feed (one malformed price becomes `NaN` on a balance); validating a sample of frames (the bad one is the one you skip); a hand-written validator (faster, and a second copy of the contract to keep in step).
- **Likely question:** "When would you stop?" When a profile on a real low-end phone shows validation in the frame budget. The first step then is a hand-written check for the `ticks` frame only, tested against the zod schema.

## 052: Shared logic lives in core; an app keeps only what depends on its router, storage or renderer

- **Chose:** after the review round I moved the logic both apps had each written into `packages/core`, with its tests: list presets and their link params (`listPreset.ts`), paging with the expired-cursor restart (`react/useStockPages.ts`), search rules and the debounced typeahead (`search.ts`, `react/useStockSearch.ts`), session and countdown labels (`sessionLabels.ts`), symbol helpers (`symbols.ts`), the retry rule (`queryRetry.ts`) and which connection states deserve a chip (`connectionNotice`). Bidi isolation followed in the next round (`bidi.ts`). Both apps now refuse to retry a 4xx and show no chip for an idle connection, because there is one copy of each rule.
- **Why:** the web and mobile builders had worked in parallel and each solved the same problems. The copies had already drifted: mobile retried rejected requests and web did not, and mobile showed "Offline" for a socket that was idle on purpose. Decision 035 was the same kind of bug one layer down.
- **Why the shared hooks use `useCallback` and `useMemo`:** the React Compiler runs only in the web build (`reactCompiler` in `apps/web/next.config.ts`). The phone app does not run it, and neither do core's own tests, so a hook in `packages/core/src/react` keeps its callbacks and derived arrays stable by hand. It is not decoration: `useLivePrice` passes its `subscribe` function to `useSyncExternalStore`, which resubscribes whenever that function's identity changes, and the test "subscribes to the quote store once, however often the row renders" in `useLivePrice.test.tsx` asserts one subscription across three renders. The rule against manual memoisation still holds inside `apps/web`.
- **Still in both apps, on purpose:**
    - **Storage adapters.** The watchlist and recent-searches stores are in core; the adapters wrap `localStorage` and AsyncStorage, and their keys differ per store.
    - **Chart path and series, and the baseline label.** Web feeds a charting library and mobile draws SVG paths, so the geometry belongs to the renderer.
    - **`listHref` and `listRoute`.** Two thin wrappers over the shared `listLinkParams`: one returns a typed Next.js route, the other an Expo Router object.
- **Rejected:** sharing components (020 still holds); leaving the copies and adding tests to both (it tests the drift in place); a separate `packages/app-logic` (core already has the rule that it imports nothing platform-specific).
- **Likely question:** "Why is X still in both apps?" If it is on the list above, because the two copies differ in something real: a router type, a storage API or a renderer. If it is not on the list, it is a miss and belongs in core.

## 053: A connection is live only after its first frame

- **Chose:** the socket client moves to `live` when the first valid frame arrives, not when the socket opens. The server greets every new connection with a heartbeat, unless the feed is paused.
- **Why:** the feed-pause switch stops ticks and heartbeats. A client that reconnected during a pause opened a socket, called itself live, and the Reconnecting chip vanished while no prices were arriving. An open socket proves the handshake, not the feed.
- **Also:** coming back from idle opens one socket. `retryNow` does nothing while a socket exists, and the idle closer (`socket/idleCloser.ts`) watches the status instead of keeping its own flag. Before, a return to the tab could connect twice.
- **Rejected:** a separate "open but silent" status. The user would see the same chip.
- **Likely question:** "What if a stock is quiet?" The greeting heartbeat arrives whether or not anything ticks.

## 054: Saved list orders expire after 10 minutes as well as by count

- **Chose:** a frozen scroll order (decision 026) is dropped 10 minutes after it was last used, as well as when more than 500 are held.
- **Why:** the count alone meant 500 abandoned scrolls stayed in memory for as long as the server ran.
- **Rejected:** a timer per order. Expired orders are swept when the next list request arrives.
- **Likely question:** "What does the user see?" The same as before for a lost cursor: a 400, and the client restarts the list and keeps the rows it has.

## 055: No avatar tiles; a row is name over ticker, a sparkline and the price

- **Chose:** I removed the coloured tile with the company's initial from rows, search results and the stock page, on both apps.
- **Why:** a mock has no source of real logos, and an initial in a coloured square says nothing the name beside it does not.
- **Rejected:** fetching logos from a third party (a network dependency and a licence question for a demo); keeping the tiles as decoration.
- **Likely question:** "Would a real app have logos?" Yes, from the data vendor, and the row has room for one.

## 056: The chip says when the session is simulated, and the closed state says "last session"

- **Chose:** `pnpm dev` keeps the market open at all hours. When the real session is closed, the server marks the status `simulated` and the chip reads "simulated session". `ALWAYS_OPEN=0 pnpm dev` runs real hours. When the market is closed, Home's column reads "Last session", not "Today", with one line under the balance saying when markets open, and the starter list is titled as last session's most traded.
- **Why:** an "Open" chip at 4 AM New York time is false without the qualifier, and "Today" over yesterday's change is wrong for this user most of the day (decision 041).
- **Rejected:** hiding the chip in development; a banner.
- **Likely question:** "Why not default to real hours?" The default has to show moving prices at whatever hour someone opens it.

## 057: Settings opens with a note and three things to try

- **Chose:** Settings starts with a short developer's note and three rows: cut the connection, switch to Arabic, search the market. The failure switches sit under a "Break it" heading with one sentence on what they do.
- **Why:** a reviewer has about five minutes. What took the most work (recovery, the mirrored layout, search at scale) is invisible unless someone goes looking for it.
- **Rejected:** a first-run tour over the app (it gets in the way of the product); leaving it to the README (not everyone reads it before opening the app).
- **Likely question:** "Would this ship?" No. Like the Settings page on web, it goes when there is a real product to show.

## 058: Smaller fixes from the second review

- **Mobile paging stall.** If the list reached its end while a refetch was running, the request for the next page was dropped and the list stopped. `apps/mobile/src/lib/useLoadAtEnd.ts` remembers the request and runs it when the refetch settles (tested in `src/test/pagedList.test.tsx`).
- **Focus gating has a test.** `apps/mobile/src/test/focusGating.test.tsx` asserts that rows hold subscriptions only while their screen is focused (decision 042).
- **Chart retry downloads again.** Retry after a failed chart download re-runs the import (`apps/web/lib/loadPriceChart.ts`, `useLoaded.ts`).
- **The client interface got smaller.** `onServerError` had no caller and is gone. `close` is required, not optional.
- **The socket is several files.** `socket/marketSocket.ts` is now under 200 lines, with frame parsing, subscriptions, listeners and the resync announcer in their own files beside it.

## 059: Stale prices get a strip with the time, not a chip

- **Chose:** when the socket is reconnecting, a strip appears under the header on every screen: "Prices paused at 8:51 PM", with "Reconnecting…" under it, or "No internet connection" when the browser says it is offline. The time is when the last frame arrived. Prices, sparklines and charts turn grey and stop flashing. The stock page repeats it beside the price: "As of 8:51 PM. Not live." When frames return, the strip reads "Back live" for one second and goes. Both apps read one value from core, `useStaleSince` (`packages/core/src/react/useStaleSince.ts`).
- **Changed from:** a small amber "Reconnecting" chip beside the market chip, with prices dimmed (decisions 011 and 050).
- **Why:** an old price shown as live is the worst bug a trading app can have. The chip was easy to miss, and "Reconnecting" describes the socket, not the numbers. What the user needs to know is that these prices are old and how old. Grey takes the red and green away, so a stale price cannot be read as a move.
- **What it costs:** the strip pushes the page down by its own height when it appears and back up when it goes. Decision 050 rejected a banner for exactly that. I accepted the shift because it happens on a connection change, not during reading, and a notice that takes no space is a notice that gets missed.
- **Rejected:** an overlay on top of the content (it hides the numbers it is about); a toast (it goes away while the problem remains); keeping the last colours and adding only the strip.
- **Likely question:** "Why not reserve the space?" A permanent empty band under the header on every screen, for a state that should be rare.

## 060: In Expo Go the header leaves room for the Tools button

- **Chose:** Expo Go draws its own blue Tools button over the top right corner of the app. When the app runs inside Expo Go, the header keeps 72 points clear there: the Settings gear moves inward in English, and Back moves inward in Arabic (`apps/mobile/src/lib/expoGo.ts`, read from `expo-constants`). In any other build the clearance is zero.
- **Why:** the button covered the gear, so the first thing a reviewer needed (Settings, with the note and the failure switches) was the one thing they could not tap. The README used to explain how to switch the button off. A reviewer should not need an instruction to reach a screen.
- **Rejected:** moving Settings into a tab (three tabs match the three things the brief asked for); leaving the instruction in the README.
- **Likely question:** "Is that not code for a tool?" Yes, one constant, and it is zero outside Expo Go.

## 061: Phone-width web gets the phone app's tab bar

- **Chose:** below 640 px the web app shows a bottom tab bar with the same three tabs as the phone app: Home, Markets and Watchlist, with the same icons, and the star fills on the active tab. Watchlist opens the one list screen in its watchlist view (`/markets/all?view=watchlist`), so no second list screen was added. The top bar keeps the logo, the language switch and the Settings gear, as the phone app's header does. From 640 px up nothing changes. The Next.js dev badge is switched off because it sat on top of the Home tab under `pnpm dev`.
- **Why:** a review on a phone found the logo, the language switch, Home, Markets and the gear all in one top bar. Investing apps put the main tabs at the bottom, within reach of a thumb, and the phone app already did. A web visitor and an app user now find things in the same place.
- **Rejected:** hiding the tab bar on detail, list and Settings pages as the phone app does with its stack screens (on the web there is no swipe back, so the tabs are the way out); moving the language switch into Settings on phones (it fits, and the Arabic version is part of the pitch).
- **Likely question:** "Why does the Watchlist tab land on a page with a Back to Markets link?" It is the same list screen every entry point uses (026). The link is still correct, and the tab marks where you are.

## 062: The session rolls over while the price feed is paused

- **Chose:** while the "Pause the price feed" switch is on, the server's tick timer still rolls the session at its start time, so the previous close moves to the new session on schedule. Before, the roll ran only inside a price step, which a paused feed skips.
- **Why:** a feed paused across the session boundary kept the old previous close. On resume the first step rolled it all at once, and every "today" change dropped to 0.00% in the middle of a session. A review caught it after leaving the feed paused overnight.
- **Rejected:** rolling inside the read paths (a read that changes state); documenting it (it is a few lines and a test).
- **What it does not change:** a price is frozen while the feed is paused, so a pause across the boundary still shows "today" at 0.00% right after it ends. That is now correct and it happens at the boundary, together with the clients' session-change refetch, not later in the session. A paused feed also records no chart samples, and the chart spaces points evenly, so a long pause squeezes into one step on the 1D chart. Restarting the market server clears both.
- **Likely question:** "What should a paused feed mean?" The upstream price source is down. The clock and the session calendar are not.

## 063: On phones, a stock page and the list get the phone app's stack header

- **Chose:** below 640 px, a stock page and the list screen swap the brand bar and the "← Markets" row for one 56 px bar: back at the start, the ticker or the list's name in the middle, and on a stock page the star at the end. It is the phone app's `StackHeader`. The list's large title becomes screen-reader only there, since the bar already shows it. From 640 px up nothing changes. The page also opts into the full screen (`viewportFit: 'cover'`), so the tab bar, the page bottom and the toast clear the iPhone home indicator, and the page keeps clear of the notch in landscape.
- **Why:** on a phone the stock page opened with two bars and about 100 px of chrome before the stock's name. The safe-area padding added in 061 resolved to zero until the page opted in, so the home indicator crossed the Markets tab on an iPhone.
- **What it costs:** on those two screens a phone has no gear and no language switch; the way to them is back or a tab, as in the phone app's stack screens. The safe-area padding is the one place the page uses left and right instead of start and end: the notch and the rounded corners are physical, so in Arabic a logical inset would pad the wrong side. The top bar and the stale strip reach under the notch in landscape so their colour does not stop short.
- **Rejected:** keeping the brand bar and putting a back arrow beside the name (two different headers across web and app); dropping the back row on phones (no visible way back).
- **Likely question:** "Why does back go to Markets, not to where I came from?" The same as on desktop. A link has a known target when the page is opened from a shared URL; going back in history could leave the app.

## 064: Desktop uses the width: a 1280 px grid, search in the top bar, columns that end together

- **Chose:** from 1024 px up, content is 1280 px wide and centred (1440 px from 1536 px up, and the Home chart grows with the screen height so a tall window has no empty band). Home, Markets and Watchlist sit next to the logo, and search moves into the top bar on every page, with `/` to focus it. Each page is two columns that end at the same height: Home is the balance, a taller chart and one row of figures, with Holdings and the watchlist in a right rail; Markets shows gainers, losers and most active side by side, then the watchlist beside the sectors; a stock page keeps the chart and its figures in the main column, with your position and About in the rail; the full list gains Market cap and Volume columns and sorts from three of its headers. Below 1024 px nothing changed, which a separate check compared element by element against the previous version at nine widths.
- **Why:** at 1440 px every page sat in a 1120 px column at phone density: a 196 px Home chart, 56 to 64 px rows, a right column that stopped halfway down. It read as crammed and empty at once. Shipped desktop investing products (Coinbase, Uniswap, Quicken, Origin, Perplexity Finance) put search in the top bar, give the chart the width, and use dense rows with column headers.
- **Rejected, after a three-reviewer panel (product design, frontend lead, first-time-investor research):** top movers on Home (Home is about your money; movers are on Markets); a fluid width past 1280 px (charts and rows stretched too wide to scan); a "More in this sector" rail on the stock page (padding the brief does not ask for); a breadcrumb (a back link is enough for two levels); sorting from every column (three that map to real server sorts, done accessibly).
- **Likely question:** "Why 1024 and not 640?" Tablets keep the layout they had, which already worked; the change is for screens wide enough to hold a rail.
