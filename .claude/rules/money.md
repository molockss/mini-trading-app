---
paths:
    - 'packages/core/src/**'
    - 'apps/*/components/**'
    - 'apps/mobile/src/**'
    - 'apps/market-server/src/**'
---

# Money

- A price is an integer number of cents. A percentage is an integer number of basis points.
- Never do arithmetic on a decimal price. Use `priceChange` and the formatters in `packages/core/src/money.ts`.
- Floats are allowed in two places: inside the formatters, and at the chart library boundary through `toDecimal` and `toMinorUnits`.
- The one-day change is always measured from `previousClose`: rows, the detail header on 1D, positions, the portfolio and the server's sorts. Longer periods use the first point of the period.
- A share quantity is an integer number of micro-shares (`MICRO_SHARES`). Value it with `positionValue` and print it with `formatQuantity`; never multiply a quantity by a price inline.
- Dirhams are for display only, through `formatAed`. Never store or calculate in them.
- Do not use `Intl` compact notation. React Native's engine does not support it; use `formatCompactNumber` and `formatCompactCurrency`.
