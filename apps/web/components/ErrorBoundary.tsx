'use client';

import type { ReactNode } from 'react';
import { Component } from 'react';

interface ErrorBoundaryProps {
    fallback: (retry: () => void) => ReactNode;
    children: ReactNode;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
    override state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    retry = () => this.setState({ failed: false });

    override render() {
        return this.state.failed ? this.props.fallback(this.retry) : this.props.children;
    }
}
