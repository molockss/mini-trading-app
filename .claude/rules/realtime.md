---
paths:
    - 'packages/core/src/socket/**'
    - 'packages/core/src/stores/**'
    - 'packages/core/src/react/**'
    - 'apps/web/components/**'
    - 'apps/web/lib/**'
    - 'apps/mobile/src/**'
    - 'apps/market-server/src/**'
---

# Realtime

- Components never open a socket. They call `useLivePrice`, which subscribes through the shared client.
- Live prices are read with `useSyncExternalStore`. Do not copy them into React state or a query cache.
- A hook that watches the whole market must return a primitive snapshot, so React can skip renders when nothing it shows has changed (see `usePortfolio`, whose snapshot is one integer), or every tick re-renders its caller.
- A list row subscribes only while it is mounted, and a long list mounts only the rows near the viewport. Never subscribe a whole list. The server caps a connection at 500 symbols and the client never asks for more; it retries the ones it held back or was refused.
- On mobile a row subscribes only while its screen is focused. Read the price with `useRowPrice` inside a list wrapped in `LiveRows`, not with `useLivePrice` directly.
- The socket closes after 30 seconds hidden or in the background (`createIdleCloser`) and reconnects on return. Do not hold it open for work nobody can see.
- A list with more than 4 pages loaded is not refetched on reconnect, focus or resync. Visible rows get a fresh price when they resubscribe.
- Any change to the tick protocol needs a test for a sequence gap, including one that only a heartbeat reveals.
- The socket must never wait for the platform to report a dead connection. Any change to reconnect logic needs a fake-timer test, including one where `close()` never calls back.
