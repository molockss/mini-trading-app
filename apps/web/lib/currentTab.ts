import { DISCOVER_PATH } from './listPreset';

export type Tab = 'home' | 'markets' | 'watchlist';

export function currentTab(pathname: string, watching: boolean): Tab | null {
    if (pathname === '/') return 'home';
    if (pathname.startsWith(DISCOVER_PATH)) return watching ? 'watchlist' : 'markets';
    return null;
}
