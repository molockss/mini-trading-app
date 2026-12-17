import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, vi } from 'vitest';

vi.mock('next/link', () => ({
    default: (props: ComponentProps<'a'>) => <a {...props} />,
    useLinkStatus: () => ({ pending: false })
}));

afterEach(cleanup);
