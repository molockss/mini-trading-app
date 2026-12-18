'use client';

import { useServerInsertedHTML } from 'next/navigation';
import { themeBootScript } from '@/lib/themeScript';

export function ThemeBoot() {
    useServerInsertedHTML(() => <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />);
    return null;
}
