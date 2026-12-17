---
paths:
    - 'packages/core/src/socket/**'
    - 'packages/core/src/stores/**'
    - 'packages/core/src/react/**'
---

# Realtime

- Components never open a socket. They call `useLivePrice`, which subscribes through the shared client.
- Live prices are read with `useSyncExternalStore`. Do not copy them into React state or a query cache.
- A hook that watches the whole market must return a primitive snapshot, so React can skip renders when nothing it shows has changed (see `usePortfolio`, whose snapshot is one integer), or every tick re-renders its caller.
- The socket must never wait for the platform to report a dead connection. Any change to reconnect logic needs a fake-timer test, including one where `close()` never calls back.
