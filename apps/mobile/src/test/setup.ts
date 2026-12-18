import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { clearStorage } from './asyncStorage';
import { router } from './router';

afterEach(() => {
    cleanup();
    clearStorage();
    Object.values(router).forEach((navigate) => navigate.mockClear());
});
