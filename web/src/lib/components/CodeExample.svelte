<!--
@component
A package's code to read and copy. Running it happens on the package page, so that a page with several
examples never starts several Pythons.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Runtime } from '../data/types';
	import CopyButton from './CopyButton.svelte';

	/** Component properties. */
	interface Props {
		/** Package slug. */
		id: string;
		/** Package name. */
		name: string;
		/** Source code. */
		code: string;
		/** Where the code runs, if it does. */
		kind: Runtime['kind'];
		/** The code as highlighted, escaped HTML. */
		html: string;
	}

	let { id, name, code, kind, html }: Props = $props();

	const labels: Record<Runtime['kind'], string> = {
		browser: 'Run or edit it in your browser',
		recorded: 'See its recorded output',
		example: 'See why it was not run'
	};
</script>

<article class="cut">
	<div class="bar">
		<h3>{name}</h3>
		<CopyButton label="Copy the {name} code" text={() => code} />
	</div>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by Shiki at build time -->
	<div class="code">{@html html}</div>
	<p>
		<a href={resolve('/packages/[id]', { id })}>
			{labels[kind]} <span class="visually-hidden">on the {name} page</span>
		</a>
	</p>
</article>

<style>
	article {
		--color-scroll: color-mix(in oklab, var(--color-graphite-muted) 80%, transparent);
		display: flex;
		flex-direction: column;
		min-width: 0;
		background: var(--color-graphite);
		color: var(--color-graphite-ink);
		overflow: hidden;
	}
	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: var(--space-2xs) var(--space-sm) 0 var(--space-lg);
	}
	h3 {
		font: 500 var(--text-md) / 1.4 var(--font-body);
		letter-spacing: normal;
	}
	.code {
		flex: 1;
	}
	.code :global(pre) {
		margin: 0;
		padding: var(--space-xs) var(--space-lg) var(--space-lg);
		font: 400 var(--text-sm) / 1.65 var(--font-outlier);
		tab-size: 4;
		overflow-x: auto;
		scrollbar-width: thin;
		scrollbar-color: var(--color-scroll) transparent;
	}
	.code :global(code) {
		font: inherit;
	}
	p {
		padding: 0 var(--space-lg);
		background: var(--color-graphite-2);
		font-size: var(--text-sm);
	}
	p a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		text-decoration-color: var(--color-graphite-muted);
	}
	p a:hover {
		text-decoration-color: currentColor;
	}
	article :focus-visible {
		outline-color: var(--color-accent-2);
		outline-offset: -2px;
	}
</style>
