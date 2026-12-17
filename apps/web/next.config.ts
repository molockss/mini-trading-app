import type { NextConfig } from 'next';

const config: NextConfig = {
    reactCompiler: true,
    transpilePackages: ['@trading/core', '@trading/tokens', '@trading/translations']
};

export default config;
