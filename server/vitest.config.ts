import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: { globalSetup: './tests/global-setup.ts', fileParallelism: false, testTimeout: 60_000, hookTimeout: 120_000,
    env: { DATABASE_URL: 'postgresql://capf:capf@localhost:5433/capf_test' } },
});
