# QA acceptance checklist

The `qa-guard` agent checks every item whose slice has landed. An item passes only when it was observed in the running app. The boxes stay empty here on purpose: the agent reports each run against a commit in the session, and anything it fails becomes a fix commit or a line under known limits in the README.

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
- [ ] The connection indicator shows live and reconnecting, each reachable by killing or pausing the server; prices dim while not live.

## Slice 4: web stock detail

- [ ] The header price updates live and the change label follows the selected period.
- [ ] Every period loads; the selected period is in the URL and survives reload and back/forward.
- [ ] Switching period keeps the previous chart visible until the new data arrives.
- [ ] On 1D the chart extends with live ticks and its last point matches the header price.
- [ ] Chart colour follows the direction of the selected period.
- [ ] An unknown symbol renders a real 404.
- [ ] History failure shows an error with retry while the live price keeps updating.

## Slice 5: watchlist and polish

- [ ] Starring from the list and from the detail page stay in sync.
- [ ] The watchlist survives reload and syncs across two open tabs.
- [ ] No hydration mismatch from stored watchlist state.
- [ ] The watchlist filter shows only starred stocks; the empty state offers a way out.
- [ ] Starring gives feedback (toast) and can be undone.
- [ ] The star is a button with a pressed state and an accessible name that includes the stock.
- [ ] Everything is reachable and operable by keyboard, with visible focus.
- [ ] Price flashes are disabled under reduced motion; live ticks are not announced to screen readers.
- [ ] Layout holds at 320px, 768px and 1280px with no horizontal scroll.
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
- [ ] `pnpm check` passes and CI is green on `main`.
- [ ] The deployed web app and server work from a phone on mobile data.
- [ ] No secrets, no dead code, no commented-out code, no TODOs without an owner.

## Slice 8: portfolio and journeys

- [ ] Home shows the balance, today's change and all-time return, and all three move with live prices.
- [ ] The balance equals the sum of the holding rows at any moment.
- [ ] Each holding row shows shares, position value and today's change, and opens the stock.
- [ ] A held stock shows "Your position"; a stock that is not held does not.
- [ ] The full list, search and the watchlist filter work at `/markets`; the back link and the 404 page lead there.
- [ ] Mobile has Home, Markets and Watchlist tabs, and Markets search filters by name or ticker.
