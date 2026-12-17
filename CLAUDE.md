# Mini Trading App

Take-home project: a stock list with live prices, a stock detail view with a historical chart, and a watchlist. One pnpm + Turborepo workspace. This file is kept short on purpose; a rule is added only after something actually went wrong.

## Layout

```
apps/web             Next.js App Router: desktop and mobile web
apps/mobile          Expo (must run in Expo Go): Home, Markets, Watchlist, Detail, Settings
apps/market-server   Mock backend: REST snapshot/history + WebSocket ticks
packages/core        Contracts, socket client, quote store, query hooks, formatters
packages/tokens      Role-named theme tokens consumed by web and mobile
packages/translations  messages/en.json and ar.json, typed translator
packages/eslint-config, packages/typescript-config
```

Apps and packages are added slice by slice. If a folder above does not exist yet, it has not been built yet.

## Commands

```bash
pnpm dev            # everything
pnpm check          # format check + lint + typecheck + test (what CI runs)
pnpm format         # prettier --write
```

## Rules

- `packages/core` and `packages/tokens` run on web and React Native: no `next/*`, `react-dom` or `react-native` imports, no `window`, `document` or `localStorage`. Globals both platforms provide (`WebSocket`, `fetch`, timers) are fine. Platform code lives in the apps.
- Apps never import from each other. Shared code goes in `packages/`.
- No user-facing string in a component. Add the key to both files in `packages/translations/messages/` and read it with `useTranslate()` (or `getTranslator()` in server components).
- Use logical CSS and style properties (`ms-`, `pe-`, `start`, `end`), never left/right, unless the element must stay left-to-right (numbers, charts, range bars), in which case set the direction on it explicitly.
- One React version for the whole workspace, pinned in the `catalog:` in `pnpm-workspace.yaml`. Expo sets it; do not bump it per package.
- TypeScript stays on 6.0.x until typescript-eslint supports 7. ESLint stays on 9.x until eslint-plugin-react (pulled in by eslint-config-next) supports 10.
- Zero lint warnings (`--max-warnings 0`). Do not disable a rule inline to get past it.
- Prettier: single quotes, 4 spaces, no trailing commas.
- Conditional classes use the object form: `cn('base', { 'text-negative': isDown })`.
- No explanatory comments in code. Names and types carry the meaning.
- React Compiler is on in the web app: no manual `useMemo`/`useCallback` without a measured reason.

## How we work

- Work lands in vertical slices. Each slice: decide, build, `/slice-gate`, commit, push.
- Commits are small and pushed straight away. One short conventional line (`feat: live stock list`), no body.
- Never commit with a failing `pnpm check`.
- Every real decision gets an entry in `docs/decisions.md` (chose / why / rejected / likely question).
- The `qa-guard` and `reviewer` agents are read-only. They report; they do not fix.
