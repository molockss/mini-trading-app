# Decisions

One entry per real decision, written when it is made. Format: what was chosen, why, what was rejected, and the question a reviewer is likely to ask.

## 001: One monorepo, two UI apps, shared core

- **Chose:** pnpm workspaces + Turborepo with `apps/web`, `apps/mobile`, `apps/market-server` and shared `packages/core` and `packages/tokens`.
- **Why:** the role covers a React web app and a React Native app. The realtime logic (socket client, quote store, formatters, contracts) is written once and both shells consume it, so a fix lands on both platforms in one commit.
- **Rejected:** a single Expo codebase rendering to web (loses the server-rendered first paint and gives a weaker desktop experience); two separate repos (contracts drift).
- **Likely question:** "Isn't a monorepo overkill for three screens?" The mock server has to be its own process anyway, and the shared contract is what justifies the workspace.

## 002: ESLint + Prettier, not Biome

- **Chose:** ESLint flat config in a shared package, Prettier for formatting, zero warnings.
- **Why:** the web app runs the React Compiler, and the rules that flag code the compiler cannot optimise ship in `eslint-plugin-react-hooks`. Next and Expo both maintain official ESLint configs.
- **Rejected:** Biome. Its advantage is speed, which does not matter at this size.
- **Likely question:** "Would you ever pick Biome?" Yes, on a large repo where lint time hurts and the compiler rules are covered another way.

## 003: TypeScript pinned to 6.0

- **Chose:** TypeScript `~6.0.3`.
- **Why:** typescript-eslint and eslint-config-next declare support for `<6.1.0`. A type-aware linter that works matters more than the newest compiler.
- **Rejected:** TypeScript 7 with peer-dependency overrides.
- **Likely question:** "Why not latest?" Found by checking peer ranges before installing, not by hitting the error.

## 004: One React version, set by Expo

- **Chose:** React `19.3.0` pinned once in the pnpm catalog.
- **Why:** an Expo SDK pins an exact React version; Next accepts a range. Two React copies in one workspace break hooks in shared packages, so the stricter consumer sets the version.
- **Rejected:** letting each app resolve its own.
- **Likely question:** "What happens on the next Expo upgrade?" One line changes in the catalog and both apps move together.

## 005: The mobile app must run in Expo Go

- **Chose:** no libraries that need a custom native build. Plain `StyleSheet` with the shared tokens, AsyncStorage for the watchlist.
- **Why:** a reviewer should be able to scan a QR code and see live prices without Xcode or Android Studio.
- **Rejected:** Unistyles and MMKV, which I use in production apps but which need a dev build.
- **Likely question:** "Would you ship it this way?" No. In production I would use a dev build and MMKV; the storage sits behind an interface so that swap is one adapter.

## 006: AI builds sequentially, agents only verify

- **Chose:** one builder session working slice by slice; read-only agents for QA and review; a hook for the checks that must always run.
- **Why:** I have to be able to explain every line. Parallel agents produce code faster than I can read it, and the slices depend on each other.
- **Rejected:** a multi-agent swarm for the build.
- **Likely question:** "Where did AI help most and least?" See `docs/ai-workflow.md`.
