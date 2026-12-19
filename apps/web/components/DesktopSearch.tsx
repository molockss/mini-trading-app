'use client';

import { useDesktop } from '@/lib/useDesktop';
import { StockSearch } from './search/StockSearch';
import { SearchShortcut } from './SearchShortcut';

export function DesktopSearch() {
    if (!useDesktop()) return null;
    return (
        <>
            <StockSearch />
            <SearchShortcut target="[data-top-search]" />
        </>
    );
}
