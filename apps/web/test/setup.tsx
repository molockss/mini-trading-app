import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, vi } from 'vitest';
import { router, useSearchParams, visit } from './navigation';

vi.mock('next/link', () => ({
    default: (props: ComponentProps<'a'>) => <a {...props} />,
    useLinkStatus: () => ({ pending: false })
}));

vi.mock('next/navigation', () => ({
    useRouter: () => router,
    useSearchParams
}));

afterEach(() => {
    cleanup();
    router.push.mockClear();
    visit('/');
});
