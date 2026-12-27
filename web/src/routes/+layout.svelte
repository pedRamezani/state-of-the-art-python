<script lang="ts">
	import type { LayoutProps } from './$types';
	import '@fontsource/familjen-grotesk/500.css';
	import '@fontsource/familjen-grotesk/600.css';
	import '@fontsource/ibm-plex-sans/400.css';
	import '@fontsource/ibm-plex-sans/500.css';
	import '@fontsource/jetbrains-mono/400.css';
	import '#lib/styles/app.css';
	import { resolve } from '$app/paths';
	import Logo from '#lib/components/Logo.svelte';
	import ModeToggle from '#lib/components/ModeToggle.svelte';
	import { formatDate } from '#lib/format.ts';
	import { DOCS_URL, REPOSITORY_URL } from '#lib/site.ts';

	let { data, children }: LayoutProps = $props();
</script>

<a class="skip key" href="#main">Skip to content</a>

<header>
	<div class="container bar">
		<a class="wordmark" href={resolve('/')}><Logo /></a>
		<nav aria-label="Main">
			<a rel="external" href={DOCS_URL}>Docs</a>
			<a rel="external" href={REPOSITORY_URL}>GitHub</a>
			<ModeToggle />
		</nav>
	</div>
</header>

<main id="main" tabindex="-1">{@render children()}</main>

<footer>
	<div class="container bar">
		<p>
			{#if data.updatedAt}
				PyPI and GitHub numbers collected on
				<time datetime={data.updatedAt}>{formatDate(data.updatedAt)}</time>.
			{/if}
			Snippets run in your browser with Pyodide, loaded from jsDelivr.
		</p>
		<a rel="external" href="{REPOSITORY_URL}/issues">Suggest a change</a>
	</div>
</footer>

<style>
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-xs) var(--space-lg);
		min-height: 64px;
	}
	header {
		border-bottom: var(--rule-hair) solid var(--color-rule);
	}
	.wordmark {
		gap: var(--space-sm);
		padding-block: var(--space-xs);
		font: 600 var(--text-lg) / 1 var(--font-display);
		letter-spacing: var(--tracking-display);
		text-decoration: none;
	}
	nav {
		display: flex;
		align-items: center;
		gap: var(--space-lg);
	}
	nav a,
	.wordmark {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	main {
		flex: 1;
	}
	main:focus {
		outline: none;
	}
	footer {
		border-top: var(--rule-hair) solid var(--color-rule);
		font-size: var(--text-sm);
		color: var(--color-ink-2);
	}
	footer .bar {
		padding-block: var(--space-lg);
	}
	.skip {
		position: absolute;
		z-index: var(--z-tooltip);
		transform: translateY(-200%);
	}
	.skip:focus {
		transform: none;
	}
</style>
