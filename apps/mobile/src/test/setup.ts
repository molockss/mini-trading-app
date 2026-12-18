import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { clearStorage } from './asyncStorage';
import { router, setFocused, setParams } from './router';

afterEach(() => {
    cleanup();
    clearStorage();
    setFocused(true);
    setParams({});
    Object.values(router).forEach((navigate) => navigate.mockClear());
});
