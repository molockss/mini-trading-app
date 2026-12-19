import type { ListLink } from '@trading/core';
import { listLinkParams } from '@trading/core';
import type { Route } from 'next';

export const DISCOVER_PATH = '/markets';
export const LIST_PATH = '/markets/all';

export function listHref(link?: ListLink): Route {
    const search = new URLSearchParams(listLinkParams(link)).toString();
    return (search ? `${LIST_PATH}?${search}` : LIST_PATH) as Route;
}

export function stockHref(symbol: string): Route {
    return `/stocks/${symbol}` as Route;
}
