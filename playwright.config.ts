import { defineConfig } from "@playwright/test";

const port = 3100;
const baseURL = `http://localhost:${port}`;
const isCI = Boolean(process.env.CI);
const runAuthenticatedE2E =
  process.env.E2E_AUTHENTICATED === "1" && Boolean(process.env.E2E_TEST_EMAIL?.trim());

export default defineConfig({
  forbidOnly: isCI,
  outputDir: "test-results",
  retries: isCI ? 2 : 0,
  // In CI, failures are also annotated on the pull request diff.
  reporter: isCI ? [["github"], ["list"]] : "list",
  testDir: "./tests/e2e",
  use: {
    baseURL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    // CI serves the production build made by the workflow, which starts faster and behaves
    // like the deployed app. Local runs keep the dev server for quick iteration.
    command: isCI ? `npm run start -- --port ${port}` : `npm run dev -- --port ${port}`,
    env: {
      ...process.env,
      NEXT_PUBLIC_APP_URL: baseURL,
      // The default suite only verifies unauthenticated UI. Explicit placeholder values
      // prevent it from reading real Supabase credentials or calling providers. The opt-in
      // authenticated suite deliberately uses the local Supabase development configuration.
      ...(runAuthenticatedE2E
        ? {}
        : {
            NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_e2e_test",
            NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
          }),
    },
    reuseExistingServer: !isCI,
    timeout: 120_000,
    url: baseURL,
  },
  workers: isCI ? 1 : undefined,
});
