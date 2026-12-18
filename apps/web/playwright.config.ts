import { defineConfig, devices } from '@playwright/test';
import { marketEnv, marketSocketUrl, marketUrl, webPort, webUrl } from './e2e/servers';

const E2E_DIST_DIR = 'dist/e2e';

export default defineConfig({
    testDir: './e2e',
    outputDir: `${E2E_DIST_DIR}/results`,
    workers: 1,
    forbidOnly: Boolean(process.env.CI),
    reporter: 'list',
    timeout: 90_000,
    use: { baseURL: webUrl, trace: 'retain-on-failure' },
    projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
    webServer: [
        {
            command: 'pnpm --filter @trading/market-server start',
            url: `${marketUrl}/health`,
            env: marketEnv,
            reuseExistingServer: false
        },
        {
            command: 'pnpm build && pnpm start',
            url: webUrl,
            env: {
                NEXT_DIST_DIR: E2E_DIST_DIR,
                WEB_PORT: String(webPort),
                NEXT_PUBLIC_MARKET_API_URL: marketUrl,
                NEXT_PUBLIC_MARKET_WS_URL: marketSocketUrl,
                MARKET_API_URL: marketUrl
            },
            timeout: 180_000,
            reuseExistingServer: false
        }
    ]
});
