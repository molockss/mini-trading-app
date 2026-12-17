# Decisions

One entry per real decision, written when it is made. Format: what was chosen, why, what was rejected, and the question a reviewer is likely to ask.

## 001: One monorepo, two UI apps, shared core

- **Chose:** pnpm workspaces + Turborepo with `apps/web`, `apps/mobile`, `apps/market-server` and shared `packages/core` and `packages/tokens`.
- **Why:** the role covers a React web app and a React Native app. The realtime logic (socket client, quote store, formatters, contracts) is written once and both shells consume it, so a fix lands on both platforms in one commit.
- **Rejected:** a single Expo codebase rendering to web (loses the server-rendered first paint and gives a weaker desktop experience); two separate repos (contracts drift).
- **Likely question:** "Isn't a monorepo overkill for three screens?" The mock server has to be its own process anyway, and the shared contract is what justifies the workspace.

## 002: ESLint + Prettier, not Biome

- **Chose:** ESLint flat config in a shared package, Prettier for formatting, zero warnings.
- **Why:** the web app runs the React Compiler, and the rules that flag code the compiler cannot optimise ship in `eslint-plugin-react-hooks`. Next and Expo both maintain official ESLint configs. Today only the web app has the React hooks rules (through Next's config); mobile and the shared hooks lint with the base config, which is a gap.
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
- **What changed:** this held for the first slices. The logo directions and the mobile half of the Arabic work were the first exceptions. From the scale work onwards the web half and the mobile half of each feature were built in parallel by separate agents, against a core and server contract that was built and tested first, with one coordinating session reviewing and owning the shared code. The QA and review agents stayed read-only throughout. What that cost is in `docs/ai-workflow.md`.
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

- **Chose:** exponential backoff with full jitter (capped), reset on the first heartbeat after a reconnect (see 019; an open socket alone does not prove the feed is alive). The server sends a heartbeat every 5 seconds; 12.5 seconds of silence closes the socket and reconnects.
- **Why:** jitter stops every client reconnecting at the same instant after an outage. The watchdog catches connections that are open but dead, which the browser can take minutes to report.
- **Rejected:** a separate "stale" status. It lasted a few milliseconds before becoming "reconnecting", so it was removed rather than shown.
- **Likely question:** "What about a backgrounded tab?" Returning to the tab or coming back online calls `retryNow`, which skips the backoff wait.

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
- **Likely question:** "Is it realistic?" Enough to exercise the UI. It has session hours now (032), but the generated history still runs around the clock, and there are no halts or corporate actions. The chip in the UI says "Simulated market".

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
- **Likely question:** "How do you handle Arabic plurals?" I avoid them: Arabic has six plural forms and neither engine guarantees `Intl.PluralRules`, so counts are written as "label: number" ("عدد الأسهم: 30").

## 026: The server pages the list, freezes the order per scroll, and hands out an opaque cursor

- **Chose:** `GET /api/stocks` returns 50 rows (100 at most), a `total` and a `nextCursor`. It sorts (`sort=marketCap|gain|drop|active|name`), filters by `sector`, searches with `q`, and answers `?symbols=` for a known set. On page one the server ranks the whole filtered list once and keeps that order under a random id; the cursor is that id plus an offset. It keeps the last 200 orders. An unknown or expired cursor answers 400 and the client restarts the list.
- **Why:** at 5,000 stocks one response is too big, and sorting by gain on the client needs every row. The order has to be frozen because prices move while the user scrolls: with a live sort, a stock that climbs between page 3 and page 4 appears twice or not at all.
- **Rejected:** offset pagination over a live sort (repeats and skips); keyset pagination on the sort value (the value itself changes between requests, so the key is not stable); sending the whole list and sorting on the client (what the first version did with 20 stocks).
- **Likely question:** "What does the frozen order cost?" Two things. A row deep in the scroll can be out of place by the time you reach it, although its price is live. And the order lives in server memory, so a restart or a second server instance loses it. With real infrastructure I would put the snapshot in a shared cache with a time limit, or sort on a key that is recomputed on a schedule.

## 027: Ticks are conflated into one batched frame per 250 ms, numbered per connection

- **Chose:** the simulator steps every 100 ms and marks the symbols whose price in cents changed. Every 250 ms each connection gets one `ticks` frame with the latest quote for each subscribed symbol that moved, and a `seq` that goes up by one. Heartbeats carry the last `seq`. If the client sees a gap, on a tick or on a heartbeat, it resubscribes (the server answers a subscribe with the current price) and tells the app to refetch, at most once every 2 seconds. Errors are typed frames (`bad_message`, `unknown_symbol`, `too_many_symbols`), a connection may hold 500 subscriptions, and a connection with more than 1 MB buffered is skipped for that flush and sent the latest price on the next.
- **Why:** nobody reads a price that changes ten times a second, and one message per tick per symbol does not survive a large list or a slow phone. Conflation loses nothing a person can see, because only the latest price matters. The sequence number replaces the old known limit "the client cannot tell how many ticks it missed".
- **Rejected:** one message per tick (the first version); replaying missed ticks from a server-side log (a price feed only needs the latest value, so a resync is cheaper and simpler than a replay); disconnecting slow clients (they would reconnect and be slow again).
- **Likely question:** "How do you know the gap path works?" The chaos control `dropRate` drops whole frames after the number is taken, and the socket tests cover a gap on a tick, a gap seen on a heartbeat, and the resync throttle.

## 028: The web list is windowed by hand; mobile tunes FlatList

- **Chose:** on web, `useWindowRange` (under 50 lines) measures the row height, works out which rows are near the viewport plus 6 either side, and the list renders only those between top and bottom padding. The page itself scrolls, not an inner box. On mobile the list is a `FlatList` with a fixed row height through `getItemLayout`, 12 rows per render batch, a window of 7 screens, and the next page requested 2 screens before the end.
- **Why:** every row is the same height, so windowing is arithmetic. Scrolling the page keeps the browser's own scroll restoration, find-on-page position and mobile address-bar behaviour. The first 20 rows are in the server HTML before any measurement happens.
- **Rejected:** a windowing library on web (TanStack Virtual would work; for fixed-height rows in a window scroll it is a dependency in place of one small hook, and I would reach for it the day rows vary in height); FlashList on mobile (a good choice in a dev build, but the app has to stay in Expo Go and FlatList met the numbers); rendering every loaded row (fine at 20, thousands of DOM nodes and subscriptions at 5,000).
- **Likely question:** "Did you measure it?" On a laptop against the local mock at 5,000 stocks: the web list holds 20 to 29 rows in the DOM when scrolled to row 5,000. Mobile mounts about 34 rows at rest and about 78 after two pages. I did not measure a fast fling on mobile, and that is listed under known limits.

## 029: Only rows on screen subscribe, and a deep list is not refetched in bulk

- **Chose:** a row calls `useLivePrice` and so holds its subscription only while it is mounted. Windowing (028) decides what is mounted, so the subscribed set follows the viewport. On reconnect, focus or resync, a list with more than 4 pages loaded is left alone; shallower queries are refetched.
- **Why:** subscribing the whole list is what broke first at scale, and the server caps a connection at 500 symbols anyway. The refetch rule follows from the same idea: TanStack Query refetches every loaded page of an infinite query, so 60 pages meant 60 requests after every reconnect, for rows nobody is looking at. The rows on screen resubscribe and the server sends each one its current price.
- **Rejected:** one subscription for the whole list (what the first version did); a "subscribe to all" channel on the server (pushes the cost to every client); refetching everything on reconnect (correct and wasteful).
- **Likely question:** "What is stale after a reconnect on a deep list?" The sparkline and market cap of rows in a list more than four pages deep, until the list is reloaded or its sort or filter changes. Prices are not. Measured: with 60 pages loaded, the web list made 0 refetch requests after a reconnect. Subscriptions on mobile peaked at 117 with several lists stacked.

## 030: Markets is a discovery screen, and one list screen serves every preset

- **Chose:** Markets opens on search with recent searches, a watchlist preview, top movers (Gainers, Losers, Most active), sector chips and a single "All stocks" row. Each of those links to one list screen that reads its preset from the URL: `/markets/all?sector=&sort=&q=&view=watchlist` on web, `stocks/list` with the same params on mobile. The old `/markets?view=watchlist` redirects.
- **Why:** with 20 stocks the list was the screen. With 5,000 it is a database, and nobody scrolls a database. Shipped investing apps open on search and a few short ranked sections and keep the full list behind a category or a sort. One list screen means one place for paging, windowing, the empty state and the error state.
- **Rejected:** keeping the full list as the Markets landing page with filters on top; a separate screen per entry point (a sector page, a gainers page, a search results page), which is four copies of the same list logic; tabs inside the list for each preset (hides the URL, so a filtered list cannot be linked or restored).
- **Likely question:** "Why is the watchlist on Markets too?" On web there is no Watchlist item in the navigation, and an empty watchlist used to be reachable only by URL. The review caught that. The preview shows suggestions when the list is empty. Mobile keeps its Watchlist tab and shows the preview on Markets only when there is something in it.

## 031: Search is ranked on the server

- **Chose:** `q` matches ticker or name and returns results in four bands: the exact ticker; then a ticker or name that starts with the query; then a later word in the name that starts with it; then any substring. Inside a band the larger company comes first. The clients debounce typing, show the first 20, and link to the list screen for the rest.
- **Why:** the client cannot rank what it has not loaded. And the first version of the ranking was wrong in a way a user notices at once: typing "ap" put small companies whose ticker starts with AP above Apple. A ticker prefix and a name prefix now share one band, ordered by market cap.
- **Rejected:** filtering the loaded pages on the client (misses everything not yet scrolled to); a substring match in market-cap order (typing a full ticker can bury the exact match under larger companies that contain it); a fuzzy matcher (typo tolerance is a real need, but it needs tuning against real queries I do not have).
- **Likely question:** "How would this change with a real backend?" The ranking would move into the search service, and the bands are the spec for it. `ranking.test.ts` holds the cases, including "ap".

## 032: The market has a session, computed on the server and shown in local time

- **Chose:** `GET /api/market` returns `status`, `opensAt`, `closesAt`, `sessionDate` and `simulated`. Hours are fixed at 14:30 to 21:00 UTC, Monday to Friday. Outside them the simulator does not step, so prices hold at the close and the change is labelled "at close". The apps show Market open or Market closed with a countdown, and a popover (web) or sheet (mobile) with the hours in the device's time zone. `ALWAYS_OPEN=1`, which `pnpm dev` sets, keeps prices moving outside hours and marks the session `simulated`, and the popover says so.
- **Why:** for someone in the Gulf the US market is closed for most of the day. An app that looks live at noon in Dubai is showing a number that has not changed since 1 a.m. Sending instants and formatting them on the device means the server never needs to know where the user is.
- **Rejected:** computing the session on the client from its own clock (every client would need the calendar, and a wrong device clock would give a wrong answer); a real exchange calendar (correct, and a dependency plus a data source for a mock); leaving the mock always open (the first version).
- **Likely question:** "What is wrong with it?" No daylight saving, so it is an hour out for part of the year. No holidays or half days. The generated history does not flatten outside hours. And the client does not yet refetch when `sessionDate` changes. All four are in the README's known limits.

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

- **Chose:** one base for "today": the previous close. The list row, the detail header on 1D, the position card, the portfolio's change, the 1D portfolio chart and the server's `gain` and `drop` sorts all use it. Longer periods use the first point of that period. The server sets the previous close at each session close.
- **Why:** this was a bug before it was a decision. The list showed +1.78% for a stock while its detail page showed −0.35%, because the list measured from the previous close and the detail page measured from the first point of the 1D chart, 24 hours earlier. Both were defensible and together they were wrong.
- **Rejected:** the first point of the 1D series as the base (disagrees with the list and with every other app); the session open (a third number, and not what "today's change" means on a quote page).
- **Likely question:** "Where is that enforced?" `stockDetailView` and `portfolioSeries` in core take the previous close as the 1D base and have tests for it, and there is a line in `.claude/rules/money.md` so a new screen does not pick its own base.

## 036: View logic lives in core, and web hydrates from a server-safe queries entry

- **Chose:** `stockDetailView` and `portfolioSeries` are pure functions in `packages/core` that turn a snapshot, a live quote and history into what the screen shows (price, base, change, chart points, which period is on screen). `useStockDetailView` and `usePortfolioSeries` wrap them. The recent-searches store sits beside the watchlist store behind the same kind of storage interface. `@trading/core/queries` exports the query definitions with no hooks in the module, so a Next.js Server Component can prefetch with them and the client hydrates the same cache keys.
- **Why:** the web and mobile detail screens had each grown their own copy of "which price, which base, which points", and they disagreed (035). One function with tests cannot disagree with itself. The queries entry exists because importing the hooks entry from a Server Component pulls client-only code into the server build.
- **Rejected:** sharing components between web and mobile (020 still holds: logic is shared, markup is not); passing server data down as props and seeding by hand (works for one query, and falls apart with an infinite query plus a filter key); marking the whole core package as client code.
- **Likely question:** "How do you stop the two entries drifting?" A test imports both and checks the queries entry is the same objects the hooks entry re-exports.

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

- **Chose:** `pnpm test:e2e` builds the web app for production, starts its own market server with chaos enabled on separate ports, and runs one spec in Chromium. It asserts five things. Prices on Markets move, the status turns to Reconnecting when the feed is paused, and it returns to Live with moving prices when the feed resumes. The Markets HTML from the server already contains prices, a sector chip leads to the list screen, and changing the sort updates the URL. Home draws the portfolio chart and follows the period into the URL. Searching "AAPL" opens Apple by keyboard, and the search then lists it under Recent. And at 1280px and 375px, none of six routes scrolls or takes focus by itself, at the top or from the middle of the page.
- **Why:** the unit and component tests cannot see the server render, the real socket or a production build together. The last assertion exists because a list that restores scroll or focuses a field on mount is a bug users feel and tests rarely catch.
- **Rejected:** a broad end-to-end suite (slow, and most of it would repeat what the component tests already cover); running it inside `pnpm check` (a production build on every local check); cross-browser projects (worth adding for Safari, not done).
- **Likely question:** "What about mobile?" Nothing at this level. Mobile has unit tests for its logic only, and that is a known limit.

## 040: What I chose not to build

- **Buy and sell.** It is where a mistake costs money. A pretend version shows nothing about confirmation, failure or a duplicate tap, so I designed the flow (`docs/product.md`) and stopped.
- **A halal label.** An obvious idea for this market, and a compliance claim. I have no screening data behind it, and an invented label is worse than none.
- **News, alerts and sign-in.** Each is a product of its own and none makes the three requested features better.
- **A "popular" list ranked by what other people hold.** There are no other people in a mock. The suggestions shown beside an empty watchlist are the most active stocks by volume.
- **An A to Z rail on the list.** It suits a contact list, where you know the name you want. Here search does that job, and "Name A–Z" is one of the sorts.
- **Likely question:** "Which of these first?" Buy, starting with its failure cases, after watching five new investors use what is here.
