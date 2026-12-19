# QA acceptance checklist

This is the input the `qa-guard` agent works through on each run, so the boxes are empty in the repo. It checks every item whose slice has landed, and an item passes only when it was observed in the running app. The agent reports each run against a commit in the session, and anything it fails becomes a fix commit or a line under known limits.

## Slice 1: market server

- [ ] The same seed and clock produce the same price series.
- [ ] The last point of a symbol's 1D history equals the price in the REST snapshot at that moment.
- [ ] Prices never go to zero or negative and moves stay within a plausible range per tick.
- [ ] Every REST response and socket message validates against the shared contract.
- [ ] Unknown symbol returns 404; a malformed socket message gets an error frame, not a crash.
- [ ] Injected latency and injected failures can be switched on without a code change.

## Slice 2: core

- [ ] One socket connection is shared no matter how many components subscribe.
- [ ] Subscriptions are reference-counted: the last unsubscribe for a symbol sends an unsubscribe frame.
- [ ] After the server is killed and restarted, the client reconnects with backoff and resubscribes on its own.
- [ ] A silent connection (missed heartbeats) is closed and reconnected without waiting for the socket to report closed.
- [ ] A burst of ticks for one symbol causes at most one store notification per frame.
- [ ] A tick for symbol A does not notify subscribers of symbol B.
- [ ] Prices travel as integer minor units; no float arithmetic on money anywhere in `core`.
- [ ] Formatters give correct output for zero, negative change, large values and sub-unit values.
- [ ] `core` has no DOM, Next.js or React Native imports.

## Slice 3: web stock list

- [ ] First paint shows real prices from the server-rendered snapshot, with no layout shift when the socket takes over.
- [ ] No hydration warnings in the console.
- [ ] Only the row whose price changed re-renders.
- [ ] Each row shows name, ticker, price in tabular numerals, change with an arrow or sign, sparkline (from 340px wide) and star. Long names may truncate on phones; the ticker and a title carry the full identity.
- [ ] Up and down are distinguishable without colour.
- [ ] Loading shows skeletons; a failed snapshot shows an error with a working retry.
- [ ] Nothing about the connection shows while live. Pausing or killing the server shows the "Prices paused at" strip and greys prices; the strip says "Back live" and goes when the feed returns.

## Slice 4: web stock detail

- [ ] The header price updates live and the change label follows the selected period.
- [ ] Every period loads; the selected period is in the URL and survives reload and back/forward.
- [ ] Switching period keeps the previous chart visible until the new data arrives.
- [ ] On 1D the last point of the chart follows live ticks and matches the header price.
- [ ] On 1D the change in the header equals the change on the same stock's list row (both from previous close).
- [ ] Chart colour follows the direction of the selected period.
- [ ] An unknown symbol renders a real 404.
- [ ] History failure shows an error with retry while the live price keeps updating.

## Slice 5: watchlist and polish

- [ ] Starring from the list and from the detail page stay in sync.
- [ ] The watchlist survives reload and syncs across two open tabs.
- [ ] No hydration mismatch from stored watchlist state.
- [ ] The watchlist list (`/markets/all?view=watchlist`) shows only starred stocks; the empty state offers a way out and suggests stocks to start with.
- [ ] Starring gives feedback (toast) and can be undone.
- [ ] The star is a button with a pressed state and an accessible name that includes the stock.
- [ ] Everything is reachable and operable by keyboard, with visible focus.
- [ ] Price flashes are disabled under reduced motion; live ticks are not announced to screen readers.
- [ ] Layout holds at 320px, 375px and 1280px with no horizontal scroll.
- [ ] Light and dark themes both meet AA contrast for text and for positive/negative values.

## Slice 6: mobile

- [ ] The app opens in Expo Go from a fresh clone with no native build.
- [ ] Markets, Watchlist and Detail show live prices from the same server as web.
- [ ] Backgrounding the app and returning reconnects and resubscribes.
- [ ] The watchlist persists across an app restart.
- [ ] Touch targets are at least 44pt; content respects safe areas.
- [ ] Airplane mode shows the reconnecting state, and recovery is automatic.

## Slice 7: repo

- [ ] A fresh clone runs with the commands in the README and nothing else.
- [ ] `pnpm check` and `pnpm test:e2e` pass locally, and both CI jobs are green on `main`.
- [ ] The app runs on other ports with `PORT`, `WEB_PORT` and the two `NEXT_PUBLIC_MARKET_*` URLs set.
- [ ] No secrets, no dead code, no commented-out code, no TODOs without an owner.

## Slice 8: portfolio and journeys

- [ ] Home shows the balance, a change that follows the selected period, and the all-time return, and all three move with live prices.
- [ ] The balance equals the sum of the holding rows at any moment.
- [ ] Each holding row shows shares, position value and today's change, and opens the stock.
- [ ] A held stock shows "Your position"; a stock that is not held does not.
- [ ] The back link on a stock and the 404 page lead to `/markets`; `/markets?view=watchlist` redirects to the list screen.
- [ ] Mobile has Home, Markets and Watchlist tabs, and Markets search finds stocks by name or ticker.

## Slice 9: scale, discovery and the list screen

Run with `pnpm dev:scale` (5,000 stocks).

- [ ] Scrolling the full list to the end never shows the same stock twice and never skips one, while prices move.
- [ ] A cursor from before a server restart answers 400 and the list restarts without an error screen.
- [ ] Scrolled deep into the list, the web DOM holds only the rows near the viewport, and the subscribed symbols match them.
- [ ] No connection holds more than 500 subscriptions. The client holds the rest back and subscribes them when others are released; a refusal names the symbols and is not a disconnect.
- [ ] With `dropRate` set, the client notices the gap, resubscribes and shows correct prices again without a reload.
- [ ] After a dropped connection with many pages loaded, the list does not refetch every page, and the visible rows show fresh prices.
- [ ] Markets shows search, the watchlist preview, top movers with Gainers, Losers and Most active, sector chips and one "All stocks" row.
- [ ] Every entry on Markets opens the same list screen with the right title, and on web the preset is in the URL and survives reload.
- [ ] Search puts an exact ticker first, and typing "ap" puts Apple at the top.
- [ ] Choosing a search result opens the stock and adds it to recent searches; recent searches survive a reload and can be cleared.
- [ ] No page scrolls or takes focus by itself on load, on web at 1280px and 375px and on mobile.

## Slice 10: session, money and Home

- [ ] With `ALWAYS_OPEN=0` outside 14:30 to 21:00 UTC, the chip says Market closed and when it opens in local time, prices do not move, and changes are the last session's, labelled "at close", not zero.
- [ ] In that state Gainers and Losers are not empty, the 1D chart covers the last session only, and no chart has points from closed hours.
- [ ] When the session opens, lists, the overview and the portfolio refetch without a reload.
- [ ] The market hours popover (web) and sheet (mobile) show the hours in the device's time zone, in both languages.
- [ ] Fractional holdings print as "2.5" and "0.0341", and the balance equals the sum of the holding rows to the cent.
- [ ] The dirham line under the balance and under a position equals the dollar value times 3.6725, rounded to two places.
- [ ] The Home chart loads for every period, and the change line beside the balance describes the period on screen.
- [ ] With no holdings, Home shows the first-step card and no chart.
- [ ] Each explained term on the stock page opens and closes by tap and by keyboard, in both languages.
- [ ] Company descriptions show in Arabic when the language is Arabic.

## Slice 11: review fixes

- [ ] Each screen shows one market chip. There is no "Live" label and no "Simulated market" chip.
- [ ] A sparkline is green, red or grey by the sign of the row's change, and never disagrees with the percentage beside it.
- [ ] A search with a typo ("micrsoft") offers "Did you mean", and choosing it runs that search. Enter during IME composition does nothing.
- [ ] With a list row focused by keyboard, scrolling it out of view keeps focus on it; scrolling back shows it in place.
- [ ] After 30 seconds with the tab hidden or the app in the background the socket closes, and prices are live again within a moment of returning.
- [ ] On mobile, opening a stock from a list drops the list's subscriptions, and going back restores them.
- [ ] Every page response carries the CSP with a nonce and the other security headers, and the console shows no CSP violation on any route.
- [ ] A stock page whose server fetch fails shows the designed error with the back link, not a blank page; an unknown symbol is still a 404.
- [ ] With the largest Dynamic Type size on iOS, rows grow up to the cap and nothing overlaps or clips.
- [ ] In Arabic, all text is Readex Pro on both apps.
- [ ] A malformed `NEXT_PUBLIC_MARKET_API_URL` stops the web app at startup with a message naming the variable.
