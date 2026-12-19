# Numo (نمّو)

A mini trading app: a live stock list, a stock page with a chart, and a watchlist. It runs as a web app and as a phone app, on one shared core, against a mock market server.

I built it for one person: someone in the Gulf buying US stocks from their phone, often for the first time. The US market is closed for most of their day, they think in dirhams, and many of them read Arabic first.

<p>
  <img src="docs/screenshots/phone-home.png" alt="Home on the phone: balance, value chart and holdings" width="30%">
  <img src="docs/screenshots/phone-stock.png" alt="A stock page on the phone with the live price and the 1D chart" width="30%">
  <img src="docs/screenshots/phone-arabic.png" alt="The phone app in Arabic, laid out right to left" width="30%">
</p>

## Run it

You need Node 22 or newer (`.nvmrc` says 24) and pnpm 9.

```bash
pnpm install
pnpm dev            # mock market on :4000, web on http://localhost:3000
```

**Web:** open http://localhost:3000.

**Phone (Expo Go):** keep `pnpm dev` running, and in a second terminal:

```bash
pnpm --filter @trading/mobile start
```

Scan the QR code with Expo Go, with the phone on the same Wi-Fi as your computer. Or press `i` for the iOS simulator. I ran it on the iOS simulator only. Android has not been run.

Other things to run:

```bash
pnpm dev:scale            # the same app with 5,000 stocks
ALWAYS_OPEN=0 pnpm dev    # real US market hours, so you can see the closed market
pnpm check                # format, lint, types and 642 unit tests
pnpm test:e2e             # 9 browser tests; first run: pnpm --filter @trading/web exec playwright install chromium
```

If port 3000 or 4000 is taken, see [`docs/engineering-notes.md`](docs/engineering-notes.md#running-on-other-ports).

## What the brief asked for

| Asked for                                | Web                                                 | Phone                          |
| ---------------------------------------- | --------------------------------------------------- | ------------------------------ |
| Stock list with name and live price      | `/markets`, `/markets/all`                          | Markets tab, then "All stocks" |
| Stock detail with live price and a chart | `/stocks/AAPL`                                      | tap any stock                  |
| Watchlist                                | star any stock; `/markets`, Watchlist tab on phones | star any stock; Watchlist tab  |

Everything else (the portfolio Home, Arabic, market hours, the dirham line) is read-only and came from thinking about who the app is for. There is no buy or sell.

## Decisions

The full log is [`docs/decisions.md`](docs/decisions.md), 62 short entries. These are the ones I would read:

- **[One shared core](docs/decisions.md#052-shared-logic-lives-in-core-an-app-keeps-only-what-depends-on-its-router-storage-or-renderer).** Contracts, money, the socket client, stores and the React hooks live in `packages/core`. The two apps add screens. A fix lands in both.
- **[One socket, batched and numbered](docs/decisions.md#027-ticks-are-conflated-into-one-batched-frame-per-250-ms-numbered-per-connection).** The server sends one frame every 250 ms with a sequence number. On a gap or a reconnect the client resubscribes and refetches. A tick re-renders only the cells showing that symbol.
- **[A list built for 5,000 rows](docs/decisions.md#026-the-server-pages-the-list-freezes-the-order-per-scroll-and-hands-out-an-opaque-cursor).** The server pages, sorts and searches, and freezes the order for a scroll so rows do not repeat or skip. Only rows on screen are drawn and subscribed.
- **[Money is integers](docs/decisions.md#008-prices-are-integer-minor-units-end-to-end).** Prices are cents and share quantities are micro-shares. Floats appear only when formatting.
- **[The closed market is a real state](docs/decisions.md#041-a-closed-market-shows-the-last-session-and-the-1d-chart-is-the-session).** My user sees it most of the day. It shows the last session, says when the market opens in local time, and the day's change has one base on every screen.
- **[Old prices never look live](docs/decisions.md#059-stale-prices-get-a-strip-with-the-time-not-a-chip).** When the feed stops, prices go grey and a strip says "Prices paused at 8:51 PM". An old price shown as live is the worst bug a trading app can have.
- **[Arabic and right to left](docs/decisions.md#025-one-translations-folder-for-both-apps-the-page-mirrors-the-numbers-and-charts-do-not).** The layout mirrors. Prices, tickers and charts stay left to right.

## Try breaking it

Settings, on web and on the phone, opens with a short note and three things to try. Under "Break it" there are switches for slow requests, failed requests, a paused price feed and dropped connections. Pause the feed and watch the prices go grey, then switch it back.

<p>
  <img src="docs/screenshots/phone-settings.png" alt="Settings on the phone: a short note and three things to try" width="30%">
  <img src="docs/screenshots/phone-paused.png" alt="The phone watchlist with the feed paused: grey prices and a strip with the time they stopped" width="30%">
</p>

## How I worked

I used Claude Code for the whole build. The rules it works under, the skills and the review agents are committed in `.claude/` and `CLAUDE.md`. Reviews were done by separate reviewer agents that can report but cannot edit. Every change was gated by format, lint, types, unit tests and browser tests, and each real decision went into the log as it was made. What went wrong along the way is written down too: [`docs/ai-workflow.md`](docs/ai-workflow.md).

## Known limits

- Not deployed. It runs locally, and the performance numbers are local.
- Android has not been run. Only the iOS simulator.
- The data is simulated: prices, history, the portfolio, fixed session hours and a fixed dirham rate.
- `pnpm dev` keeps the market open around the clock, so charts include nights and weekends and a US stock can tick on a Sunday. `ALWAYS_OPEN=0 pnpm dev` runs real session hours.
- No sign-in, and no buy or sell. The buy flow is designed in [`docs/product.md`](docs/product.md), not built.
- First-load JavaScript on the web is 261 to 276 kB gzipped, which is heavy for five screens.

The rest, with measurements, is in [`docs/engineering-notes.md`](docs/engineering-notes.md).
