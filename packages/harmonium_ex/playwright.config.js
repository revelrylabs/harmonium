import {defineConfig} from '@playwright/test'

// Runs the example app (example/example.exs) and drives it in Chromium.
const port = process.env.PORT ?? '4099'

export default defineConfig({
  testDir: 'test/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {baseURL: `http://localhost:${port}`},
  webServer: {
    command: 'elixir example/example.exs',
    env: {PORT: port},
    url: `http://localhost:${port}`,
    // The first run downloads and compiles the dependencies.
    timeout: 300_000,
  },
})
