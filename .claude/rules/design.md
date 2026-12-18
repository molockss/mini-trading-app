---
paths:
    - 'apps/web/**'
    - 'apps/mobile/src/**'
    - 'packages/tokens/**'
---

# Design

- Colours come from `packages/tokens` by role name. No hex values and no palette names in app code.
- A new text and background pairing needs a contrast assertion in `packages/tokens/src/colors.test.ts`.
- Direction is never shown by colour alone: pair it with an arrow or a sign.
- The colour of a change, and of the sparkline beside it, is the sign of the change from its base. Never colour a line by its own slope.
- One market chip per screen. A connection chip appears only when the connection is not live. Do not add a "Live" label.
- Check layouts at 320px, 375px and 1280px on web.
- Numbers that change use tabular figures.
- Touch targets are at least 44 by 44.
- Every list and chart has a loading, an empty and an error state.
