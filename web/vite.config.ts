import process from 'node:process';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import Icons from 'unplugin-icons/vite';
import { defineConfig } from 'vitest/config';

/**
 * Read the path the site is served from, such as `/state-of-the-art-python` on GitHub Pages.
 *
 * @returns The base path, or an empty string at the root of a domain.
 */
function readBasePath(): '' | `/${string}` {
	const base = process.env.BASE_PATH ?? '';
	return base.startsWith('/') ? `/${base.slice(1)}` : '';
}

export default defineConfig({
	plugins: [
		sveltekit({ adapter: adapter({ fallback: '404.html' }), paths: { base: readBasePath() } }),
		Icons({ compiler: 'svelte' })
	],
	worker: { format: 'es' },
	...(process.env.VITEST ? { resolve: { conditions: ['browser'] } } : {}),
	test: {
		environment: 'jsdom',
		include: ['src/**/*.test.ts'],
		setupFiles: ['./vitest.setup.ts'],
		coverage: {
			include: ['src/lib/**/*.{ts,svelte}'],
			exclude: [
				'src/lib/data/**',
				'src/lib/runner/worker.ts',
				'src/lib/testing.ts',
				'src/lib/runner/fake-worker.ts'
			],
			thresholds: { lines: 90, functions: 90, statements: 90 }
		}
	}
});
