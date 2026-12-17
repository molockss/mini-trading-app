import { screen } from '@testing-library/react';
import { messages } from '@trading/translations';
import { describe, expect, it } from 'vitest';
import { renderWithMarket } from '@/test/renderWithMarket';
import { ConnectionStatus } from './ConnectionStatus';

describe('ConnectionStatus', () => {
    it('renders the Arabic label under the Arabic locale', () => {
        renderWithMarket(<ConnectionStatus />, { locale: 'ar' });

        expect(messages.ar['status.connecting']).toBe('جارٍ الاتصال');
        expect(screen.getByRole('status')).toHaveTextContent(messages.ar['status.connecting']);
        expect(screen.getByRole('status')).not.toHaveTextContent(messages.en['status.connecting']);
    });
});
