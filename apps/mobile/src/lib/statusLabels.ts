import type { ConnectionStatus } from '@trading/core';
import type { MessageKey } from '@trading/translations';

export const STATUS_LABELS: Record<ConnectionStatus, MessageKey> = {
    idle: 'status.offline',
    connecting: 'status.connecting',
    live: 'status.live',
    reconnecting: 'status.reconnecting'
};
