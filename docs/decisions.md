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

## 006: AI builds sequentially, agents only verify

- **Chose:** one builder session working slice by slice; read-only agents for QA and review; a hook for the checks that must always run.
- **Why:** I have to be able to explain every line. Parallel agents produce code faster than I can read it, and the slices depend on each other.
- **Rejected:** a multi-agent swarm for the build.
- **Later exceptions:** the logo directions and the mobile half of the Arabic work were built by agents, each on an isolated piece. See `docs/ai-workflow.md`.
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
- **Known limit:** the app is US dollars only. `money.ts` fixes the locale and currency, the contract's `currency` field is always `USD`, and holdings are whole shares. Other currencies need a minor-unit exponent per currency (fils are thousandths in some Gulf currencies), and fractional shares need a fixed-point quantity.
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
- **Likely question:** "Is it realistic?" Enough to exercise the UI. It is always open and has no gaps, halts or corporate actions, and the chip in the UI says "Simulated market".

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

- **Chose:** the header shows a portfolio value, today's change and the all-time return, then the top movers. Holdings come from `GET /api/portfolio` on the mock server (a fixed demo account of five positions). The value is recomputed from live prices in `usePortfolio`.
- **Why:** the earlier header read "Most of the market is falling". It looked amateur, and no shipped investing app opens that way. Wealthsimple, Revolut, Fidelity and Quicken all lead with a quiet label, one large balance and a small coloured change line. This supersedes the header described in 017.
- **Rejected:** hard-coding a balance in the client (it would not move with prices, and the brief asks for a backend that behaves like the real thing); a portfolio screen with buy and sell (outside the brief).
- **Likely question:** "Does the balance re-render the page on every tick?" No. The hook asks the socket only for the held symbols, and its snapshot is one integer, the value in cents, so React re-renders the header only when that number changes.

## 024: Home is "your money", Markets is the full list, and a held stock shows your position

- **Chose:** Home shows the balance, your holdings (shares, position value, today's change) and the top movers. The full list with search and the watchlist filter moved to Markets (`/markets` on web, its own tab on mobile, which gained search). A stock you hold shows a "Your position" card: value, shares, average cost, today's return and total return, all computed from the live price by `positionOf`.
- **Why:** I had only used design references for single screens. Reviewing the journeys end to end (Revolut, N26, Lightyear, Questrade, Fidelity) showed two gaps: a balance with nothing under it to explain it, and a detail page that looked the same whether or not you held the stock.
- **Rejected:** buy and sell (every reference has them, but the brief is list, detail and watchlist, and a fake order flow is surface without substance); a portfolio value chart (it would need invented account history).
- **Likely question:** "Isn't the portfolio outside the brief?" Yes, and it is read-only for that reason. The three required features are unchanged; the portfolio is one endpoint, one pure module with tests, and one hook on top of the same live price store.

## 025: One translations folder for both apps; the page mirrors, the numbers and charts do not

- **Chose:** `packages/translations/messages/en.json` and `ar.json`, read by web and mobile through one typed `t(key, values)`. The key type is derived from the English file, so a missing or misspelt key fails typecheck, and a test checks both files have the same keys and placeholders. On web the language lives in a cookie and the server renders `<html lang dir>`, so there is no flash and it works without JavaScript. On mobile it follows the device language until the user picks one in Settings.
- **What does not mirror:** prices, percentages, charts, sparklines and range bars stay left-to-right with Latin digits in Arabic, as Gulf trading apps show them. Values inserted into Arabic sentences are wrapped in Unicode isolates, otherwise "$211.55" renders as "211.55$".
- **Rejected:** a translation library per app (two catalogues to keep in step for about a hundred strings); locale in the URL path on web (right for public, indexed pages, but this is an app behind a login, and it would double every route); `I18nManager.forceRTL` on mobile (needs an app restart and is unreliable in Expo Go; setting `direction` on the root view mirrors the tree at once).
- **Not translated:** company names, tickers and the "About" text come from the API in English. A real backend would send localised names.
- **Likely question:** "How do you handle Arabic plurals?" I avoid them: Arabic has six plural forms and neither engine guarantees `Intl.PluralRules`, so counts are written as "label: number" ("عدد الأسهم: 30").
