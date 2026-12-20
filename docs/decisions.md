# Decisions

The choices that shaped the app. An entry says what I chose, why, and what I turned down, plus the cost and when I would revisit it where those are real.

Entries were written as the decisions were made and later grouped by area. A reversal gets a **Changed:** line saying what it replaced. A new entry goes at the end of its section.

## Realtime

### Live prices live outside React, on one socket

- **Chose:** a store keyed by symbol, read with `useSyncExternalStore` and fed by one shared socket. Ticks are flushed once per animation frame. The client counts subscribers per symbol and reconciles with the server in a microtask. TanStack Query holds request data only.
- **Why:** a context or a query holding every price re-renders every row on every tick. Per-symbol subscriptions render only the row that moved. When the list unmounts and a stock page mounts in the same commit, a symbol released and taken again sends nothing.
- **Rejected:** React Context; ticks in the query cache (re-renders every list consumer); Redux (a dependency for one map); a socket per component.

### One batched, numbered frame every 250 ms

- **Chose:** the simulator steps every 100 ms. Every 250 ms each connection gets one `ticks` frame with the latest quote for each subscribed symbol that moved, and a `seq` that goes up by one. Heartbeats carry the last `seq`. On a gap the client resubscribes and asks the app to refetch, at most once every 2 s.
- **Why:** nobody reads a price that changes ten times a second, and a message per tick per symbol does not survive a long list on a slow phone. Only the latest price matters, so conflation loses nothing a person can see.
- **Rejected:** one message per tick (the first version); replaying missed ticks from a log (a resync is cheaper); disconnecting slow clients (they come back slow). A connection with over 1 MB buffered skips a flush instead.

### Reconnect with jittered backoff; live only after a frame

- **Chose:** full-jitter backoff from 500 ms, capped at 15 s. The server sends a heartbeat every 5 s and greets each new connection with one. After 12.5 s of silence the client drops the socket and reconnects. It counts as `live` on the first frame, and the backoff resets then. After 30 s hidden or in the background the socket closes on purpose, and coming back reconnects at once.
- **Why:** 12.5 s is two and a half heartbeats. One late beat is normal on a phone; two plus slack for timer drift is a dead connection. A browser can take a minute to report a dead socket. A hidden tab was getting four frames a second for nobody.
- **Changed:** the first version waited for `close()` to call back, reset the backoff on open and called an open socket live. A server that accepted and dropped was retried at full speed, and a reconnect during a feed pause showed live with no prices arriving.
- **Rejected:** an "open but silent" status. It lasted a few milliseconds before becoming reconnecting.

### Old prices go grey under a strip with the time

- **Chose:** while reconnecting, a strip under the header says "Prices paused at 8:51 PM", then "Reconnecting…" or "No internet connection". Prices, sparklines and charts go grey and stop flashing. The stock page adds "As of 8:51 PM. Not live." When frames return the strip says "Back live" for a second. Both apps read `useStaleSince` from core. Healthy has no label.

    | State                                     | What shows                                                     |
    | ----------------------------------------- | -------------------------------------------------------------- |
    | `live`                                    | Nothing extra.                                                 |
    | `connecting` (first attempt)              | Web: nothing, prices are server-rendered. Mobile: a grey chip. |
    | `reconnecting`                            | The strip and grey prices.                                     |
    | `idle` (nothing subscribed, or 30 s away) | Nothing. Prices are the last snapshot.                         |

- **Why:** an old price shown as live is the worst bug a trading app can have. A chip was easy to miss and "Reconnecting" describes the socket, not the numbers. Grey removes red and green, so a stale price cannot read as a move.
- **Changed:** replaced an amber "Reconnecting" chip, which had rejected a banner because it moves the layout.
- **Cost:** the strip does push the page down. It happens on a connection change, not mid-read, and a permanent empty band for a rare state is worse.
- **Rejected:** an overlay (hides the numbers it is about); a toast (leaves while the problem stays).

### Only rows on screen subscribe, under a 500-symbol cap

- **Chose:** a row subscribes through `useLivePrice` while it is mounted, and [windowing](#the-web-list-is-windowed-by-hand-mobile-tunes-flatlist) decides what is mounted. On mobile the row's screen must also be focused. The client never asks for more than 500 symbols, and when the server refuses some, `too_many_symbols` names them and the client asks again later. On reconnect, a list more than 4 pages deep is not refetched.
- **Why:** a navigation stack keeps every screen mounted, so three lists deep meant three lists of subscriptions: 117 at peak, now 45, and 6 with a stock page on top. The old error frame did not say which symbols were refused, so those rows went quiet. TanStack Query refetches every loaded page, so 60 pages meant 60 requests per reconnect.
- **Rejected:** raising the cap (moves the cliff); unmounting screens under the top one (loses scroll position).
- **Cost:** deep in a list, sparklines and market caps stay stale after a reconnect until the list reloads. Prices do not.

### Every frame is validated

- **Chose:** each incoming frame goes through the zod schema before the store. A frame that fails is dropped.
- **Why:** one malformed price is a `NaN` balance. The largest frame the server can send (500 quotes, 24.5 KB) takes about 135 µs to parse and validate against 80 µs to parse alone, Node on a laptop.
- **Rejected:** trusting the feed; validating a sample (the bad frame is the one you skip); a hand-written validator (a second copy of the contract).
- **Revisit when:** a profile on a low-end phone shows validation in the frame budget. I have not measured a phone.

### A tick moves the chart's last point; bars come from the server

- **Chose:** the live price updates the last point in place. The 1D history is refetched every minute and brings real bars.
- **Why:** the first version appended a point per tick. The chart library spaces points by index, so within minutes the day had scrolled off and the chart showed the last few minutes. A cold review found it in the library source.
- **Rejected:** appending and re-fitting each tick; building bars on the client (two sources of truth).

## Money and market data

### Money is integers

- **Chose:** prices are integer cents from the server to the stores, and percent change is integer basis points. Share quantities are integer millionths of a share. Decimals appear only when formatting and in the chart library. The dirham line is cents times 36,725 over 10,000, marked "≈".
- **Why:** float arithmetic on money drifts, and `price - previousClose` has to be exact. The buy flow I designed buys by amount, so shares are fractional, and a float quantity would bring floats back. The dirham is pegged at 3.6725, so a constant is fine for an approximation.
- **Rejected:** decimal strings (every consumer parses); a decimal library; a live FX rate; prices converted to dirhams (they would match no other source).
- **Cost:** US dollars only. Other currencies need their own minor-unit exponent; some Gulf currencies use thousandths.

### The one-day change is measured from the previous close, everywhere

- **Chose:** one base for "today": the previous close. List rows, the stock page on 1D, positions, the portfolio and the server's gain and drop sorts all use it. `stockDetailView` and `portfolioSeries` in core hold the rule, with tests.
- **Why:** it was a bug first. The list showed +1.78% for a stock while its page showed −0.35%, because the page measured from the first point of the 1D chart, 24 hours earlier. Both numbers were reasonable on their own and contradicted each other.
- **Rejected:** the first point of the 1D series; the session open (a third number).

### The mock market is seeded, with US session hours

- **Chose:** history is a seeded random walk generated backwards from today's price, and live ticks continue it. `GET /api/market` returns the session: 14:30 to 21:00 UTC on weekdays, with prices holding outside it. Each app shows one chip, "Market closed · opens 6:30 PM", in the device's time zone. `pnpm dev` keeps the market open and the chip then says "simulated session".
- **Why:** every period agrees with every other, every chart ends on the live price, and tests assert exact output. The server sends instants, so it never needs to know where the user is. "Opens 6:30 PM" is something a person can plan around.
- **Rejected:** random data per period (the charts disagree); session logic on the client (a wrong device clock gives a wrong answer); a real exchange calendar.
- **Changed:** the server started with the 20 curated stocks and `pnpm dev:scale` ran 5,000. It now starts with 5,000 by default, so every run shows the list at the size it was built for. `MARKET_SIZE=20` brings back the short list.
- **Cost:** no daylight saving, so it is an hour out for part of the year. No holidays or half days.

### A closed market shows the last session

- **Chose:** the previous close rolls at the next open, not at the close. While the market is shut, changes, movers and sorts describe the last session, labelled "at close". With `ALWAYS_OPEN=0` the 1D chart is that session. The clients refetch when the session changes.
- **Why:** the market is shut seventeen and a half hours a day, most of this user's day. Rolling at the bell showed 0.00% on every stock and empty Gainers and Losers then. The app looked broken exactly when most people open it.
- **Changed:** the first version rolled at the close. Later the roll was found to run only inside a price step, so a feed paused across the open zeroed every change mid-session on resume. The timer now rolls the session while paused: a paused feed means the price source is down, not the clock.
- **Rejected:** a "last session change" beside a zeroed "today" (two numbers for one idea); hiding changes while closed.

### The server pages the list and freezes the order per scroll

- **Chose:** `GET /api/stocks` returns 50 rows and a cursor, and sorts, filters and searches. On page one the server ranks the list once and keeps the order under a random id. Orders expire 10 minutes after last use, or past 500 held. An unknown cursor answers 400 and the client restarts.
- **Why:** at 5,000 stocks one response is too big, and a gain sort needs every row. Prices move while you scroll, so with a live sort a stock that climbs between pages appears twice or not at all.
- **Rejected:** offset paging over a live sort (repeats and skips); keyset paging on the sort value (it changes between requests); the whole list to the client (the first version, with 20 stocks).
- **Cost:** a row far down can be out of place by the time you reach it, though its price is live. Orders live in memory, so a restart loses them.
- **Revisit when:** there is a second server instance. Then the order goes in a shared cache with a time limit.

### Search is ranked on the server

- **Chose:** four bands: exact ticker, then ticker or name prefix, then a later word's prefix, then any substring, larger companies first. Typeahead takes 20, keeps no frozen order and debounces 200 ms. An empty result may offer one "Did you mean Microsoft?" by edit distance.
- **Why:** the client cannot rank what it has not loaded. The first ranking put small AP tickers above Apple for "ap". Typeahead used to take one of the 500 order slots. Someone who types "micrsoft" and sees an empty box has learned nothing.
- **Rejected:** filtering loaded pages on the client; fuzzy matching inside the ranking (needs real queries to tune); correcting silently.
- **Revisit when:** there is a real search service. The bands in `ranking.test.ts` are its spec.

## Product and UI

### Home is the balance and a chart

- **Chose:** the portfolio value, the dirham line, a change line for the selected period, a value chart with the stock page's periods, the return beside "You put in", and the holdings. A held stock's page gets a "Your position" card. The header renders only when the value in cents changes.
- **Why:** a chart over time answers "how am I doing?", the question people open an investing app with. A percentage means little without the amount behind it.
- **Changed:** this is the fourth Home. A plain table, then a sentence about the market that looked amateur, then a balance with top movers. The movers moved to Markets and the value chart took their place.
- **Cost:** the chart is today's holdings at past prices. It does not know when anything was bought, so it is not an account history.
- **Rejected:** buy and sell; an allocation donut (the holdings list already says what you hold).

### Markets is for discovery, and one list screen serves every preset

- **Chose:** Markets opens on search, a watchlist preview, top movers, sectors and an "All stocks" row. Each links to one list screen that reads its preset from the URL.
- **Why:** with 20 stocks the list was the screen. With 5,000 it is a database, and nobody scrolls a database. One list screen is one place for paging, windowing and the empty and error states.
- **Rejected:** the full list with filters on top; a screen per entry point (four copies of the list logic); tabs inside the list (the filter could not be linked).

### Arabic: the page mirrors, the numbers and charts do not

- **Chose:** one `en.json` and `ar.json` for both apps, read through a typed `t()`, with a test that both files have the same keys. Web keeps the language in a cookie and renders `<html lang dir>` on the server. Mobile sets `direction` on the root view. Prices, charts and range bars stay left to right with Latin digits, as Gulf trading apps show them. Values in Arabic sentences are wrapped in Unicode isolates.
- **Why:** no flash, and no JavaScript needed. Without isolates "$211.55" renders as "211.55$".
- **Rejected:** a library per app; the locale in the URL (right for indexed public pages, and it doubles every route); `I18nManager.forceRTL` (needs a restart, unreliable in Expo Go).
- **Cost:** company names come in English. Counts avoid Arabic's six plural forms by reading "label: number".

### Terms on the stock page explain themselves on tap

- **Chose:** Previous close, Market cap, Volume and the two ranges open one plain sentence in a popover or a sheet.
- **Why:** the user is often investing for the first time. The page should not send them to a search engine to read its own labels.
- **Rejected:** a glossary screen; hover tooltips (no hover on a phone); longer labels (they do not fit at 320 px).

### Text follows Dynamic Type up to 1.4 times

- **Chose:** all mobile text goes through one `Text` component capped at 1.4. Row heights use the same scale, so `getItemLayout` stays exact.
- **Why:** a row holds a name, a sparkline, a price and a change on one line, and windowing needs a known height.
- **Rejected:** ignoring the setting; no cap.
- **Cost:** people on the largest sizes get less than they asked for. A stacked row layout would fix it and is not built.

### Phone-width web borrows the phone app's tabs and stack header

- **Chose:** below 640 px the web has the phone app's bottom tabs. The stock page and the list use one 56 px bar with back, the title and the star. The page sets `viewportFit: 'cover'` so the tabs clear the iPhone home indicator.
- **Why:** on a phone the top bar held five controls, and a stock page had about 100 px of chrome before the name. Safe-area padding was zero until the page opted in, so the home indicator crossed the Markets tab.
- **Rejected:** hiding the tabs on inner pages as the app does (the web has no swipe back).
- **Cost:** those two screens have no gear or language switch on a phone. The safe-area padding is the one place using left and right: the notch is physical, so a logical inset pads the wrong side in Arabic.

### Desktop uses the width

- **Chose:** from 1024 px, content is 1280 px wide, search moves into the top bar with `/` to focus it, and each page is two columns that end at the same height. The full list gains Market cap and Volume columns and sorts from three headers. Below 1024 px nothing changed, checked element by element at nine widths.
- **Why:** at 1440 px every page sat in a 1120 px column at phone density: a 196 px Home chart and a right column that stopped halfway down. Tablets keep the layout that already worked.
- **Rejected:** top movers on Home (Home is about your money); a fluid width past 1280 px (rows too wide to scan); sorting from every column (only three map to server sorts).

### What I chose not to build

- **Chose:** no buy or sell, no halal label, no news, alerts or sign-in.
- **Why:** buy and sell is designed in `docs/product.md` instead. A halal label is a compliance claim, and I have no screening data behind it.
- **Revisit when:** five new investors have used what is here. Buy comes first, starting with its failure cases.

## Platform and tooling

### One monorepo; shared logic lives in core

- **Chose:** pnpm and Turborepo with web, mobile and the market server as apps, and `core` and `tokens` as packages. Core holds contracts, money, the socket, stores, view logic, paging, search and the retry rule. An app keeps only what depends on its router, storage or renderer.
- **Why:** the two apps were built in parallel and their copies drifted. Mobile retried rejected requests and web did not. Mobile showed "Offline" for a socket idle on purpose. The two stock pages disagreed on the [1D base](#the-one-day-change-is-measured-from-the-previous-close-everywhere).
- **Rejected:** shared components (the platforms share logic, not markup); one Expo codebase for web (no server-rendered first paint); tests on both copies (that tests the drift in place).
- **Cost:** hooks in `packages/core/src/react` memoise by hand, because only the web build runs the React Compiler. `useSyncExternalStore` resubscribes when `subscribe` changes identity, and a test asserts one subscription across three renders.

### The phone app runs in Expo Go

- **Chose:** no native modules outside Expo Go: Expo Router, `StyleSheet`, a `react-native-svg` chart and AsyncStorage. The watchlist sits behind an async storage interface in core, with optimistic toggles and serialised writes. In Expo Go the header keeps 72 pt clear of the Tools button, which covered the Settings gear.
- **Why:** anyone can scan a QR code and see live prices without Xcode.
- **Rejected:** Unistyles and MMKV (they need a dev build); a server-side watchlist (needs identity).
- **Cost:** Hermes has no compact number format, so "96.9M" printed as "96,862,297". `money.ts` formats it by hand.
- **Revisit when:** it ships. Then a dev build and MMKV, and the storage swap is one adapter.

### Every web route renders on demand, with prices in the HTML

- **Chose:** pages fetch or prefetch on the server and the client hydrates. For a live price the newer of snapshot and tick wins. No static pages. The stock route has no `loading.tsx`, so an unknown symbol returns a real 404.
- **Why:** prices in the first HTML mean no loading flash. Every page depends on the language cookie, a [per-request nonce](#a-content-security-policy-with-a-per-request-nonce) and fresh prices, so a prerendered shell would hold only the top bar. A loading boundary would send a 200 before "not found".
- **Rejected:** client-only fetching; partial prerendering (the static part is too small); a skeleton on the stock route.
- **Cost:** opening a stock waits for the server, tens of milliseconds locally.
- **Revisit when:** stock pages need to be public and indexed.

### The web list is windowed by hand; mobile tunes FlatList

- **Chose:** `useWindowRange`, under 50 lines, renders the rows near the viewport plus 6 each side, and the page scrolls rather than an inner box. Mobile uses `FlatList` with `getItemLayout`.
- **Why:** every row is the same height, so windowing is arithmetic. At 5,000 stocks, scrolled to the bottom, the web DOM holds 20 to 29 rows.
- **Rejected:** TanStack Virtual (a dependency in place of one small hook); FlashList (FlatList met the numbers).
- **Cost:** find-on-page sees only rendered rows.
- **Revisit when:** rows vary in height.

### Theme tokens are TypeScript; web gets CSS variables from them

- **Chose:** `packages/tokens` exports role-named colours for light and dark. Web injects them as CSS variables and Tailwind's default palette is off. A test checks AA contrast for every text pair.
- **Why:** one source for both apps, and nobody can reach for `text-red-500`.
- **Rejected:** colour-named tokens; a Tailwind-only theme mobile cannot read.
- **Cost:** two tile tints and one shadow are still hand-written in both apps.

### A content security policy with a per-request nonce

- **Chose:** `proxy.ts` builds the policy per request with a fresh nonce. Connections go to self and the market server only. The theme script is allowed by its hash. The end-to-end run fails on any violation.
- **Why:** the app renders company text from an API. Next.js's inline data scripts change per request, so they cannot be hashed ahead of time.
- **Rejected:** a static policy with `'unsafe-inline'` scripts (passes a scanner, stops nothing); `strict-dynamic`.
- **Cost:** `style-src 'unsafe-inline'` stays, for the list's padding attribute and the theme `<style>` element.

### Errors stay where they happen; observability is vitals and logs

- **Chose:** a failed query shows Retry in place. The chart has its own error boundary. A failed stock fetch renders inside the normal page, back link included. 4xx responses are not retried. Web vitals go to a collector when one is configured.
- **Why:** a chart library throwing should not take the live price down. Nothing is deployed, so Sentry would be configuration with no data.
- **Rejected:** one boundary at the root (every failure is a blank page).
- **Revisit when:** it is deployed. Error reporting first, then real-user vitals, then reconnects, sequence gaps and time spent reconnecting.

### One Playwright run, in its own CI job

- **Chose:** `pnpm test:e2e` builds web for production, starts a 600-stock market with chaos on, and runs nine Chromium tests. They cover headers and CSP, the paused strip, server-rendered prices, search, windowing under a real wheel, and seven routes that must not scroll or grab focus on load.
- **Why:** unit tests cannot see the server render, the socket, the headers and a production build together. jsdom has no layout.
- **Rejected:** a broad suite; running it inside `pnpm check`; cross-browser (Safari is worth adding).

### ESLint with the compiler rules, and pinned versions

- **Chose:** a shared ESLint flat config and Prettier, zero warnings. TypeScript 6.0, ESLint 9 and one React version in the pnpm catalog.
- **Why:** the React Compiler's rules ship as ESLint rules, and they caught a ref read during render on the first run. typescript-eslint and `eslint-plugin-react` do not support the next majors yet. Expo pins an exact React, and two copies break hooks in shared packages.
- **Rejected:** Biome (speed does not matter at this size); newer majors with peer overrides.
- **Revisit when:** the plugins support TypeScript 7 and ESLint 10.
