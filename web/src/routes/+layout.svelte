<script lang="ts">
	import type { LayoutProps } from './$types';
	import '@fontsource/familjen-grotesk/500.css';
	import '@fontsource/familjen-grotesk/600.css';
	import '@fontsource/ibm-plex-sans/400.css';
	import '@fontsource/ibm-plex-sans/500.css';
	import '@fontsource/jetbrains-mono/400.css';
	import '#lib/styles/app.css';
	import SearchIcon from '~icons/lucide/search';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Logo from '#lib/components/Logo.svelte';
	import ModeToggle from '#lib/components/ModeToggle.svelte';
	import { formatDate } from '#lib/format.ts';
	import { isSearchShortcut } from '#lib/keyboard.ts';
	import { focusSearch, SEARCH_ID } from '#lib/search-field.ts';
	import { DOCS_URL, REPOSITORY_URL } from '#lib/site.ts';

	let { data, children }: LayoutProps = $props();
	let header: HTMLElement;
	/** Whether the header is out of the way, because the reader scrolls down. */
	let hidden = $state(false);
	let position = 0;

	/** Hide the header while the reader scrolls down, and bring it back when they scroll up. */
	function onscroll(): void {
		// Safari scrolls past both ends and back, which is not a change of direction.
		const end = document.documentElement.scrollHeight - innerHeight;
		const next = Math.max(0, Math.min(scrollY, end));
		if (next > header.offsetHeight && Math.abs(next - position) < 8) return;
		hidden = next > position && next > header.offsetHeight;
		position = next;
	}

	/**
	 * Search from any page with the shortcut that the header shows.
	 *
	 * @param event The key press.
	 */
	function onkeydown(event: KeyboardEvent): void {
		if (!isSearchShortcut(event)) return;
		event.preventDefault();
		if (!focusSearch()) void goto(resolve(`/#${SEARCH_ID}`));
	}
</script>

<svelte:window {onkeydown} {onscroll} />

<a class="skip key" href="#main">Skip to content</a>

<header bind:this={header} class={{ hidden, home: page.route.id === '/' }}>
	<div class="container bar">
		<a class="wordmark" href={resolve('/')}><Logo /></a>
		<!-- The homepage introduces the same links itself. -->
		{#if page.route.id !== '/'}
			<nav aria-label="Main">
				<a
					href={resolve('/stacks')}
					aria-current={page.route.id === '/stacks' ? 'page' : undefined}
				>
					Starter stacks
				</a>
				<a href={resolve('/start')} aria-current={page.route.id === '/start' ? 'page' : undefined}>
					New to Python?
				</a>
			</nav>
		{/if}
		<div class="tools">
			<a
				class="search"
				href="{resolve('/')}#{SEARCH_ID}"
				aria-keyshortcuts="/"
				onclick={(event) => {
					if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
					if (focusSearch()) event.preventDefault();
				}}
			>
				<SearchIcon aria-hidden="true" />
				<span>Search</span>
				<kbd aria-hidden="true">/</kbd>
			</a>
			<a class="github" rel="external" href={REPOSITORY_URL}>GitHub</a>
			<ModeToggle />
		</div>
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
		<ul>
			<li><a rel="external" href={DOCS_URL}>How this site is built</a></li>
			<li><a rel="external" href={REPOSITORY_URL}>GitHub</a></li>
			<li><a rel="external" href="{REPOSITORY_URL}/issues">Suggest a change</a></li>
		</ul>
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
		position: sticky;
		top: 0;
		z-index: var(--z-sticky-nav);
		border-bottom: var(--rule-hair) solid var(--color-rule);
		background: var(--color-paper);
		transition: transform var(--dur-short) var(--ease-out);
	}
	/* Tab still reaches the links, and brings the header back. */
	header.hidden:not(:has(:focus-visible)) {
		transform: translateY(-100%);
	}
	/* The search and the categories of the homepage stick there instead. */
	@media (max-width: 60rem) {
		header.home,
		header.home.hidden {
			position: static;
			transform: none;
		}
	}
	.wordmark {
		gap: var(--space-sm);
		padding-block: var(--space-xs);
		font: 600 var(--text-lg) / 1 var(--font-display);
		letter-spacing: var(--tracking-display);
		text-decoration: none;
	}
	nav,
	.tools {
		display: flex;
		align-items: center;
		gap: var(--space-lg);
	}
	nav {
		margin-right: auto;
	}
	nav a {
		text-decoration: none;
		white-space: nowrap;
	}
	nav a:hover {
		text-decoration: underline;
	}
	nav a[aria-current] {
		color: var(--color-accent-deep);
		font-weight: 500;
	}
	.search {
		gap: var(--space-xs);
		padding: 0 var(--space-sm);
		border-radius: var(--radius-input);
		background: var(--color-paper-2);
		color: var(--color-ink-2);
		text-decoration: none;
	}
	.search:hover {
		background: var(--color-paper-3);
		color: var(--color-ink);
	}
	@media (min-width: 60rem) {
		.search {
			width: 16rem;
		}
	}
	kbd {
		margin-left: auto;
		padding: var(--space-2xs) var(--space-xs);
		border: var(--rule-hair) solid var(--color-rule-2);
		border-radius: var(--radius-input);
		font: 400 var(--text-xs) / 1 var(--font-outlier);
	}
	.tools a,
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
	footer ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--space-lg);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	footer a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	@media (hover: none) {
		kbd {
			display: none;
		}
	}
	/* The name gets its own line here, above the links. */
	@media (max-width: 48rem) {
		.wordmark:has(+ nav) {
			flex-basis: 100%;
		}
		/* Keeps what takes the focus below the taller header. */
		:global(html) {
			scroll-padding-top: 8rem;
		}
		header .bar {
			row-gap: 0;
			padding-block: var(--space-2xs);
		}
	}
	@media (max-width: 40rem) {
		header .bar {
			column-gap: 0;
		}
		nav {
			gap: var(--space-md);
			font-size: var(--text-sm);
		}
		.tools {
			gap: 0;
		}
		.search {
			justify-content: center;
			width: 44px;
			padding: 0;
			background: transparent;
		}
		.search span {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
		kbd,
		.tools .github {
			display: none;
		}
	}
	@media (max-width: 22rem) {
		nav {
			font-size: var(--text-xs);
		}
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
