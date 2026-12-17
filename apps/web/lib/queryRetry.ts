import { ApiError } from '@trading/core';

const MAX_RETRIES = 1;

function isRejectedRequest(error: unknown): boolean {
    return error instanceof ApiError && error.status >= 400 && error.status < 500;
}

export function retryServerFaults(failures: number, error: unknown): boolean {
    return failures < MAX_RETRIES && !isRejectedRequest(error);
}
