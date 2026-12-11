import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

const port = process.env.JT_TEST_PORT || '43819';
const baseURL = `http://127.0.0.1:${port}/JT/`;

export default defineConfig({
  testDir: './tests',
  outputDir: join(tmpdir(), 'jt-demo-playwright'),
  reporter: 'list',
  use: { baseURL, browserName: 'chromium', reducedMotion: 'reduce' },
  webServer: {
    command: 'node scripts/server.mjs',
    env: { JT_PORT: port },
    url: baseURL,
    reuseExistingServer: false
  }
});
