import type { ListLink } from '@trading/core';
import { listLinkParams } from '@trading/core';

const LIST_PATH = '/stocks/list';

export function listRoute(link?: ListLink) {
    return { pathname: LIST_PATH, params: listLinkParams(link) } as const;
}
