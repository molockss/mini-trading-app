import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { clearStorage } from './asyncStorage';
import { router, setFocused } from './router';

afterEach(() => {
    cleanup();
    clearStorage();
    setFocused(true);
    Object.values(router).forEach((navigate) => navigate.mockClear());
});
