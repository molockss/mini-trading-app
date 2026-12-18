import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
    plugins: [react()],
    define: { __DEV__: 'false' },
    resolve: {
        alias: [
            { find: /^@\//, replacement: local('./src/') },
            { find: /^react-native$/, replacement: local('./src/test/reactNative.tsx') },
            { find: /^react-native-svg$/, replacement: local('./src/test/svg.tsx') },
            {
                find: /^react-native-safe-area-context$/,
                replacement: local('./src/test/safeArea.tsx')
            },
            { find: /^expo-router$/, replacement: local('./src/test/router.ts') },
            { find: /^expo-(constants|localization)$/, replacement: local('./src/test/expo.ts') },
            {
                find: /^@react-native-async-storage\/async-storage$/,
                replacement: local('./src/test/asyncStorage.ts')
            }
        ]
    },
    test: {
        environment: 'jsdom',
        setupFiles: ['./src/test/setup.ts'],
        include: ['src/**/*.test.{ts,tsx}']
    }
});
