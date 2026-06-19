import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    browserName: 'chromium',
    channel: 'chrome',
    headless: true,
  },
  webServer: [
    {
      cwd: '.',
      command: 'npm run dev -- --host 127.0.0.1 --port 4173 --mode e2e',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      cwd: '../bank_management',
      command: 'cmd /c ".\\mvnw.cmd -Dspring-boot.run.arguments=\"--server.port=8081 --app.seed.reset-on-startup=true\" spring-boot:run"',
      url: 'http://127.0.0.1:8081/api/cars/available',
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
})
