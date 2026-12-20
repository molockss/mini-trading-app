# Numo (نمّو)

A mini trading app: a live stock list, a stock page with a chart, and a watchlist. It runs as a web app and as a phone app, on one shared core, against a mock market server.

I built it for one person: someone in the Gulf buying US stocks from their phone, often for the first time. The US market is closed for most of their day, they think in dirhams, and many of them read Arabic first.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/phone-splash.png" alt="The launch screen" width="250"><br>Launch</td>
    <td align="center"><img src="docs/screenshots/phone-home.png" alt="Home on the phone: balance, value chart and holdings" width="250"><br>Home</td>
    <td align="center"><img src="docs/screenshots/phone-markets.png" alt="Markets with the watchlist and top movers, prices live" width="250"><br>Markets, prices live</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/phone-stock.png" alt="A stock page on the phone with the live price and the 1D chart" width="250"><br>Stock page, 1D to 5Y</td>
    <td align="center"><img src="docs/screenshots/phone-watchlist.png" alt="The watchlist with five starred stocks" width="250"><br>Watchlist</td>
    <td align="center"><img src="docs/screenshots/phone-arabic.png" alt="Home in Arabic, laid out right to left" width="250"><br>Home in Arabic</td>
  </tr>
</table>

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/web-markets.png" alt="Markets on the web at desktop width: top movers, watchlist and sectors" width="100%"><br>Web: Markets</td>
    <td align="center"><img src="docs/screenshots/web-stock.png" alt="A stock page on the web with the live chart and your position" width="100%"><br>Web: stock page</td>
  </tr>
</table>

## What the brief asked for

| Asked for                                | Web                                                 | Phone                          |
| ---------------------------------------- | --------------------------------------------------- | ------------------------------ |
| Stock list with name and live price      | `/markets`, `/markets/all`                          | Markets tab, then "All stocks" |
| Stock detail with live price and a chart | `/stocks/AAPL`                                      | tap any stock                  |
| Chart with 1D, 1W and 1Y                 | on every stock page, plus 1M, 3M and 5Y             | same                           |
| Watchlist                                | star any stock; `/markets`, Watchlist tab on phones | star any stock; Watchlist tab  |

Everything else (the portfolio Home, Arabic, market hours, the dirham line) is read-only and came from the user described above. There is no buy or sell.

## Run it

You need Node 22 or newer (`.nvmrc` says 24) and pnpm 9.

```bash
pnpm install
pnpm dev            # mock market with 5,000 stocks on :4000, web on http://localhost:3000
```

**Web:** open http://localhost:3000.

**Phone (Expo Go):** keep `pnpm dev` running, and in a second terminal:

```bash
pnpm --filter @trading/mobile start
```

Scan the QR code with Expo Go, with the phone on the same Wi-Fi as your computer. Or press `i` for the iOS simulator.

Other things to run:

```bash
MARKET_SIZE=20 pnpm dev   # only the 20 curated stocks
ALWAYS_OPEN=0 pnpm dev    # real US market hours, so you can see the closed market
pnpm check                # format, lint, types and unit tests
pnpm test:e2e             # 9 browser tests; first run: pnpm --filter @trading/web exec playwright install chromium
```

If port 3000 or 4000 is taken, see [`docs/engineering-notes.md`](docs/engineering-notes.md#running-on-other-ports).

## Decisions

The full log is [`docs/decisions.md`](docs/decisions.md), grouped by area. These are the ones I would read:

- **[One shared core](docs/decisions.md#one-monorepo-shared-logic-lives-in-core).** Contracts, money, the socket client, stores and the React hooks live in `packages/core`. The two apps add screens. A fix lands in both.
- **[One socket, batched and numbered](docs/decisions.md#one-batched-numbered-frame-every-250-ms).** The server sends one frame every 250 ms with a sequence number. On a gap or a reconnect the client resubscribes and refetches. A tick re-renders only the rows showing that symbol.
- **[A list built for 5,000 rows](docs/decisions.md#the-server-pages-the-list-and-freezes-the-order-per-scroll).** The server pages, sorts and searches, and freezes the order for a scroll so rows do not repeat or skip. Only rows near the screen are drawn and subscribed.
- **[Money is integers](docs/decisions.md#money-is-integers).** Prices are cents and share quantities are micro-shares. Floats appear only when formatting.
- **[The closed market is a real state](docs/decisions.md#a-closed-market-shows-the-last-session).** My user sees it most of the day. It shows the last session, says when the market opens in local time, and the day's change has one base on every screen.
- **[Old prices never look live](docs/decisions.md#old-prices-go-grey-under-a-strip-with-the-time).** When the feed stops, prices go grey and a strip says "Prices paused at 8:51 PM". A stale price must never look live.
- **[Arabic and right to left](docs/decisions.md#arabic-the-page-mirrors-the-numbers-and-charts-do-not).** The layout mirrors. Prices, tickers and charts stay left to right.

## Try breaking it

Settings, on web and on the phone, opens with a short note and three things to try. Under "Break it" there are switches for slow requests, failed requests, a paused price feed and dropped connections. Pause the feed and watch the prices go grey, then switch it back.

<p>
  <img src="docs/screenshots/phone-settings.png" alt="Settings on the phone: a short note and three things to try" width="30%">
</p>

## How I worked

I used Claude Code for the whole build. The rules it works under, the skills and the review agents are committed in `.claude/` and `CLAUDE.md`. Reviews were done by agents with no edit tools. Checks and reviews are in [`docs/ai-workflow.md`](docs/ai-workflow.md).

## Known limits

- Not deployed. It runs locally, and the performance numbers are local.
- The data is simulated: prices, history, the portfolio, fixed session hours and a fixed dirham rate.
- `pnpm dev` keeps the market open around the clock, so charts include nights and weekends and a US stock can tick on a Sunday. `ALWAYS_OPEN=0 pnpm dev` runs real session hours.
- No sign-in, and no buy or sell. The buy flow is designed in [`docs/product.md`](docs/product.md), not built.

The rest, with measurements, is in [`docs/engineering-notes.md`](docs/engineering-notes.md).
