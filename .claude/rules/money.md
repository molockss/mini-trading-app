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
- Do not use `Intl` compact notation. React Native's engine does not support it; use `formatCompactNumber` and `formatCompactCurrency`.
