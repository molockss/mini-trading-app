'use client';

import { useState } from 'react';

const NONE = -1;

export function useActiveOption(count: number, resetKey: string) {
    const [active, setActive] = useState({ key: resetKey, index: NONE });
    const index = active.key === resetKey && active.index < count ? active.index : NONE;

    const move = (offset: 1 | -1) => {
        if (count === 0) return;
        const from = index === NONE && offset === -1 ? count : index;
        setActive({ key: resetKey, index: (from + offset + count) % count });
    };

    return { index, move };
}
