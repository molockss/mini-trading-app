'use client';

import type { FocusEvent } from 'react';
import { useEffect, useRef } from 'react';

export function useDismiss<Container extends HTMLElement>(active: boolean, dismiss: () => void) {
    const container = useRef<Container>(null);

    useEffect(() => {
        if (!active) return;
        const dismissOnOutsidePress = (event: PointerEvent) => {
            if (!container.current?.contains(event.target as Node)) dismiss();
        };
        document.addEventListener('pointerdown', dismissOnOutsidePress);
        return () => document.removeEventListener('pointerdown', dismissOnOutsidePress);
    }, [active, dismiss]);

    const onBlur = (event: FocusEvent) => {
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) dismiss();
    };

    return { ref: container, onBlur };
}
