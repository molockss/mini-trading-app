'use client';

import { useEffect } from 'react';

export function SearchShortcut({ target }: { target: string }) {
    useEffect(() => {
        const focus = (event: KeyboardEvent) => {
            if (event.key !== '/' || event.isComposing) return;
            if (event.metaKey || event.ctrlKey || event.altKey) return;
            const typing = event.target;
            if (typing instanceof HTMLElement && typing.isContentEditable) return;
            if (typing instanceof Element && typing.closest('input, textarea, select')) return;
            const field = document.querySelector<HTMLInputElement>(`${target} input`);
            if (!field || field.offsetParent === null) return;
            event.preventDefault();
            field.focus();
        };
        document.addEventListener('keydown', focus);
        return () => document.removeEventListener('keydown', focus);
    }, [target]);
    return null;
}
