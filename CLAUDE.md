# Mini Trading App

Take-home project: a stock list with live prices, a stock detail view with a historical chart, and a watchlist. One pnpm + Turborepo workspace. This file is kept short on purpose; a rule is added only after something actually went wrong.

## Layout

```
apps/web             Next.js App Router: desktop and mobile web
apps/mobile          Expo (must run in Expo Go): Home, Markets, Watchlist, list, Detail, Settings
apps/market-server   Mock backend: paged REST lists, search, history, session + WebSocket ticks
packages/core        Contracts, socket client, stores, view logic, query hooks, formatters
packages/tokens      Role-named theme tokens consumed by web and mobile
packages/translations  messages/en.json and ar.json, typed translator
packages/eslint-config, packages/typescript-config
```

`apps/web/AGENTS.md` is written by Next.js itself and left as generated.

Product context is in `docs/product.md`; read it before changing what a screen shows.

## Commands

```bash
pnpm dev            # market server (20 stocks, always open) and web
pnpm dev:scale      # the same with 5,000 stocks
pnpm check          # format check + lint + typecheck + unit tests
pnpm format         # prettier --write
pnpm test:e2e       # Playwright against a production build of web and a 600-stock market
```

CI runs two jobs: `pnpm check` then a production build of web, and `pnpm test:e2e`. Other ports: `PORT` (market server) and `WEB_PORT` (web) pass through `pnpm dev`.

```bash
pnpm --filter @trading/market-server bench   # cost of validating a full tick frame
pnpm --filter @trading/web analyze           # bundle report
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
- React Compiler is on in the web app: no manual `useMemo`/`useCallback` in `apps/web` without a measured reason. Hooks in `packages/core/src/react` are the exception: the phone app does not run the compiler, so a shared hook keeps the callbacks and arrays it returns stable by hand (see "One monorepo; shared logic lives in core" in `docs/decisions.md`).
- Server Components import query definitions from `@trading/core/queries`, never from `@trading/core/react`.
- Every entry point to a list of stocks links to the one list screen (`listHref` on web, `listRoute` on mobile). Do not add a second list screen.
- Logic that both apps need goes in `packages/core` with its tests (list presets, paging, search, session labels, retry). An app keeps only what depends on its router, storage or renderer. Check core before writing a helper in an app.
- No debug logging or debug network calls left in a component.
- A new inline `<script>` needs the request nonce or a hash in `apps/web/lib/contentSecurityPolicy.ts`. The end-to-end run fails on any CSP violation.
- Mobile text uses `@/components/Text`, never `Text` from `react-native`, so the Dynamic Type cap and the Arabic typeface apply everywhere.

## How we work

- Work lands in vertical slices. Each slice: decide, build, `/slice-gate`, commit, push.
- A commit message is one short conventional line (`feat: live stock list`), no body.
- Every commit must install and pass `pnpm check` on its own. When one working tree is cut into several commits, check out each one and run `pnpm install --frozen-lockfile && pnpm check` before pushing. A `package.json` change and its `pnpm-lock.yaml` change go in the same commit.
- If a round cannot be split into commits that each pass, make it one commit. The history has rounds where only the last commit is green (`docs/ai-workflow.md`); do not add more.
- Every real decision gets an entry in `docs/decisions.md` (chose / why / rejected, plus cost and revisit-when where they apply).
- The `qa-guard` and `reviewer` agents report; they do not fix. They have a shell but no Edit or Write tool.
- Change the contract in `packages/core` and the server first, with tests, then the apps. Restart the market server after a contract change.
- One driver per simulator or browser at a time. Two agents on one simulator produce scrolls and taps nobody asked for.
- When web and mobile are built in parallel, each builder stays inside its own app. Shared code changes go through the coordinating session.
