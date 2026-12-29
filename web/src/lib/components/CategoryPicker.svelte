<!--
@component
The categories: a list that stays in view on wide screens, and a button that opens it on narrow ones.

The list is a native popover, so the button also works without JavaScript.
-->
<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { resolve } from '$app/paths';
	import ChevronIcon from '~icons/lucide/chevron-down';
	import type { ResolvedCategory } from '../catalog';

	/** Component properties. */
	interface Props {
		/** The categories to choose from. */
		categories: ResolvedCategory[];
		/** How many jobs match in each category, by its slug. */
		counts: Record<string, number>;
		/** The chosen category, or an empty string for all of them. */
		selected: string;
		/** Called with the new choice. */
		onselect: (id: string) => void;
	}

	let { categories, counts, selected, onselect }: Props = $props();

	const ALL = 'All categories';
	/** The width from which the styles below show the list instead of the button. */
	const isWide = new MediaQuery('width > 60rem');
	const total = $derived(Object.values(counts).reduce((sum, count) => sum + count, 0));
	const title = $derived(categories.find(({ id }) => id === selected)?.title ?? ALL);
	let list: HTMLElement;

	$effect(() => {
		if (selected) showCurrent();
	});

	// An open popover would lie on top of the page after turning a tablet.
	$effect(() => {
		if (isWide.current) list.hidePopover();
	});

	/** Scroll a long list to the chosen category if it is out of view, without scrolling the page. */
	function showCurrent(): void {
		const current = list.querySelector<HTMLElement>('[aria-current]');
		if (!current) return;
		const top = current.offsetTop - list.scrollTop;
		if (top < 0 || top + current.offsetHeight > list.clientHeight)
			list.scrollTop = current.offsetTop - list.clientHeight / 2;
	}

	/**
	 * Choose in place. Without JavaScript, or in a new tab, the link opens the category's page.
	 *
	 * @param event The click on a category link.
	 * @param id The category, or an empty string for all of them.
	 */
	function select(event: MouseEvent, id: string): void {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		onselect(id);
		list.hidePopover();
	}
</script>

{#snippet link(id: string, name: string, count: number)}
	<li>
		<a
			href={id ? resolve('/categories/[id]', { id }) : resolve('/#jobs')}
			aria-current={selected === id ? 'true' : undefined}
			onclick={(event) => {
				select(event, id);
			}}
		>
			{name}
			<span class="count">
				{count}
				<span class="visually-hidden">{count === 1 ? 'job' : 'jobs'}</span>
			</span>
		</a>
	</li>
{/snippet}

<button type="button" popovertarget="category-picker">
	<span><span class="visually-hidden">Category:</span> {title}</span>
	<ChevronIcon aria-hidden="true" />
</button>
<nav
	bind:this={list}
	id="category-picker"
	aria-label="Categories"
	popover="auto"
	ontoggle={showCurrent}
>
	<ul>
		{@render link('', ALL, total)}
		{#each categories as { id, title: name } (id)}
			{@render link(id, name, counts[id] ?? 0)}
		{/each}
	</ul>
</nav>

<style>
	button {
		display: none;
	}
	/* Most of these undo what browsers do to a popover. */
	nav {
		display: block;
		position: sticky;
		/* Keeps the search box beside it below the page's scroll padding, or typing would scroll. */
		inset: calc(var(--space-3xl) - var(--space-lg)) auto auto;
		width: auto;
		max-height: calc(100dvh - var(--space-3xl));
		margin: 0;
		padding: 0;
		border: 0;
		overflow-y: auto;
		scrollbar-width: thin;
		background: transparent;
		color: inherit;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-xs);
		min-height: 44px;
		padding: 0 var(--space-xs);
		border-radius: var(--radius-input);
		color: var(--color-ink-2);
		font-size: var(--text-sm);
		line-height: 1.25;
		text-decoration: none;
	}
	a:focus-visible {
		/* The list cuts off what lies outside it. */
		outline-offset: -2px;
	}
	a:hover {
		background: var(--color-paper-3);
		color: var(--color-ink);
	}
	a[aria-current] {
		background: var(--color-accent-wash);
		color: var(--color-accent-deep);
	}
	.count {
		position: relative;
		color: var(--color-muted);
		font-variant-numeric: tabular-nums;
	}
	a[aria-current] .count {
		color: inherit;
	}
	@media (forced-colors: active) {
		a[aria-current] {
			text-decoration: underline;
		}
	}
	@media (max-width: 60rem) {
		button {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: var(--space-xs);
			width: 100%;
			min-width: 0;
			min-height: 44px;
			padding: 0 var(--space-sm);
			border: var(--rule-hair) solid var(--color-muted);
			border-radius: var(--radius-input);
			background: var(--color-paper);
			color: var(--color-ink);
			font-size: var(--text-md);
			text-align: start;
			cursor: pointer;
		}
		nav {
			position: fixed;
			inset: auto 0 0;
			width: 100%;
			max-height: 80dvh;
			/* The page behind the open list stays where it is. */
			overscroll-behavior: contain;
			padding: var(--space-sm) var(--gutter);
			border-top: var(--rule-hair) solid var(--color-rule-2);
			border-radius: var(--radius-card) var(--radius-card) 0 0;
			background: var(--color-paper);
		}
		nav:not(:popover-open) {
			display: none;
		}
		nav::backdrop {
			background: var(--color-graphite);
			opacity: 0.5;
		}
		button > span {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		button > :global(svg) {
			flex: none;
		}
		a {
			font-size: var(--text-md);
		}
	}
</style>
