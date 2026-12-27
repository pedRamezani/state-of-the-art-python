import process from 'node:process';
import { defineConfig } from '@playwright/test';

/** Set BROWSER_PATH to use an installed Chromium-based browser instead of Playwright's own. */
const executablePath = process.env.BROWSER_PATH;

export default defineConfig({
	testDir: 'tests',
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	timeout: 60_000,
	use: {
		baseURL: 'http://localhost:4173',
		launchOptions: executablePath ? { executablePath } : {}
	},
	webServer: {
		command: 'npm run build && npm run preview -- --port 4173 --strictPort',
		port: 4173,
		timeout: 60_000
	}
});
