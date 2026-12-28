<script lang="ts">
	import { onMount, tick } from 'svelte';
	import type { PageProps } from './$types';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import CategoryPicker from '#lib/components/CategoryPicker.svelte';
	import JobList from '#lib/components/JobList.svelte';
	import KnownPackage from '#lib/components/KnownPackage.svelte';
	import ReleaseField from '#lib/components/ReleaseField.svelte';
	import SnippetRunner from '#lib/components/SnippetRunner.svelte';
	import { focusSearch, SEARCH_ID } from '#lib/search-field.ts';
	import { searchJobs } from '#lib/search.ts';
	import { REPOSITORY_URL, SITE_NAME } from '#lib/site.ts';

	let { data }: PageProps = $props();

	let query = $state('');
	let categoryId = $state('');
	let section: HTMLElement;
	let form: HTMLFormElement;
	let browser: HTMLElement;
	let results: HTMLElement;
	const found = $derived(searchJobs(data.categories, data.known, query, categoryId));
	const count = $derived(found.jobs.length);
	const elsewhere = $derived(
		count === 0 ? Object.values(found.counts).reduce((sum, matches) => sum + matches, 0) : 0
	);
	const categoryTitle = $derived(data.categories.find(({ id }) => id === categoryId)?.title);
	const requestUrl = $derived(
		`${REPOSITORY_URL}/issues/new?title=${encodeURIComponent(`Missing job: ${query.trim()}`)}`
	);

	onMount(() => {
		const parameters = new URLSearchParams(location.search);
		query = parameters.get('q') ?? '';
		const wanted = parameters.get('category') ?? '';
		if (data.categories.some((category) => category.id === wanted)) categoryId = wanted;
	});

	afterNavigate(({ type }) => {
		if (location.hash === `#${SEARCH_ID}` && !isReturning(type)) {
			focusSearch();
			return;
		}
		const isFiltered = query.trim() !== '' || categoryId !== '';
		// A fragment names its own target, and a reader who already scrolled stays there.
		if (!isFiltered || location.hash || scrollY > 0 || isReturning(type)) return;
		void tick().then(() => {
			form.scrollIntoView();
			// Tab and screen readers continue from the search, as after a link to its heading.
			section.focus({ preventScroll: true });
		});
	});

	/**
	 * Check whether the reader has been on this page before, so that it keeps its scroll position.
	 *
	 * @param type How SvelteKit got to this page.
	 * @returns True after going back or forward, and after a reload.
	 */
	function isReturning(type: string): boolean {
		if (type !== 'enter') return type === 'popstate';
		const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
		return entry !== undefined && entry.type !== 'navigate';
	}

	/**
	 * Filter by a category.
	 *
	 * @param id The category, or an empty string for all of them.
	 */
	function selectCategory(id: string): void {
		categoryId = id;
		updateAddress();
		showResults();
	}

	/** Far down the page, go back to where the new results start. */
	function showResults(): void {
		// On narrow screens, the filters stay at the top and cover what is behind them.
		const covered = Math.max(0, form.getBoundingClientRect().bottom - 1);
		if (results.getBoundingClientRect().top < covered) browser.scrollIntoView();
	}

	/** Keep the address in step with the filters, so that a filtered list can be shared. */
	function updateAddress(): void {
		const url = new URL(location.href);
		for (const [key, value] of [
			['q', query],
			['category', categoryId]
		] as const) {
			if (value) url.searchParams.set(key, value);
			else url.searchParams.delete(key);
		}
		history.replaceState(history.state, '', url);
	}

	/** Keep the query, but look in every category. */
	function searchEverywhere(): void {
		categoryId = '';
		updateAddress();
	}

	/** Show every job again. */
	function clear(): void {
		query = '';
		categoryId = '';
		updateAddress();
	}
</script>

<svelte:head>
	<title>{SITE_NAME}: the best package for each job</title>
	<meta
		name="description"
		content="One recommended Python package per job, with the reason, the alternatives and code you can run in the browser."
	/>
</svelte:head>

<div class="container hero">
	<div class="intro">
		<h1>The Python package for each job</h1>
		<p class="lead">One pick per job, why it wins, and code you can run here.</p>
		<a class="key" href="#jobs">Browse the jobs</a>
		<div class="starts">
			<p>Starting a project? <a href={resolve('/stacks')}>See what you need</a></p>
			<p>New to Python? <a href={resolve('/start')}>Start here</a></p>
		</div>
	</div>
	<SnippetRunner
		id={data.featured.id}
		name={data.featured.name}
		snippet={data.featured.snippet}
		html={data.featured.html}
		version={data.featured.version}
	/>
</div>

{#if data.updatedAt}
	<div class="releases"><ReleaseField releases={data.releases} now={data.updatedAt} /></div>
{/if}

<section
	bind:this={section}
	id="jobs"
	class="container catalogue"
	aria-labelledby="jobs-title"
	tabindex="-1"
>
	<h2 id="jobs-title">What do you need to do?</h2>
	<p class="caveat">
		The picks are opinions and a starting point. Your project may need something else.
	</p>
	<div bind:this={browser} class="browser">
		<div class="filters">
			<form
				bind:this={form}
				role="search"
				onsubmit={(event) => {
					event.preventDefault();
				}}
			>
				<label class="search">
					<span>Search jobs and packages</span>
					<input
						id={SEARCH_ID}
						type="search"
						name="q"
						autocomplete="off"
						bind:value={query}
						oninput={() => {
							updateAddress();
							showResults();
						}}
					/>
				</label>
				<p role="status">
					{count}
					{count === 1 ? 'job' : 'jobs'}
					{#if categoryTitle}<span class="visually-hidden">in {categoryTitle}</span>{/if}
				</p>
			</form>

			<div class="side">
				<CategoryPicker
					categories={data.categories}
					counts={found.counts}
					selected={categoryId}
					onselect={selectCategory}
				/>
			</div>
		</div>

		<div bind:this={results} class="results">
			{#if query.trim() === ''}
				{#each data.categories.filter(({ id }) => !categoryId || id === categoryId) as category (category.id)}
					<section aria-labelledby="category-{category.id}">
						<h2 class="category" id="category-{category.id}">
							<a href={resolve('/categories/[id]', { id: category.id })}>{category.title}</a>
						</h2>
						<JobList jobs={category.jobs} />
					</section>
				{/each}
			{:else if count > 0}
				{#if found.isApproximate}
					<p class="note">Nothing is spelled exactly like that. These are close matches.</p>
				{/if}
				{#each found.comparisons as comparison (comparison.known.id)}
					<KnownPackage {...comparison} />
				{/each}
				<div class="ranked"><JobList jobs={found.jobs} /></div>
			{:else}
				<div class="empty">
					<p>No job matches these filters.</p>
					<div class="actions">
						{#if elsewhere > 0}
							<button type="button" class="key" onclick={searchEverywhere}>
								Search all categories
							</button>
						{/if}
						<button type="button" class="key" onclick={clear}>Show all jobs</button>
					</div>
					<p>
						Is a job missing?
						<a rel="external" href={requestUrl}>Request it on GitHub</a>
					</p>
				</div>
				{#if found.suggestions.length > 0 && elsewhere === 0}
					<p class="note">These match part of your search:</p>
					<div class="ranked"><JobList jobs={found.suggestions} /></div>
				{/if}
			{/if}
		</div>
	</div>
</section>

<style>
	.hero {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		align-items: center;
		gap: var(--gap-columns);
		padding-block: var(--space-xl);
	}
	.intro {
		display: grid;
		justify-items: start;
		gap: var(--space-lg);
	}
	.intro h1 {
		font-size: var(--text-display-s);
	}
	.starts {
		color: var(--color-ink-2);
	}
	.starts a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--color-ink);
		font-weight: 500;
	}
	.catalogue {
		padding-block: var(--space-3xl) var(--section-gap-s);
	}
	.catalogue:focus {
		outline: none;
	}
	.caveat {
		margin-top: var(--space-sm);
		color: var(--color-ink-2);
	}
	/* On wide screens, the search and the categories are columns of their own. */
	.filters {
		display: contents;
	}
	form {
		display: flex;
		align-items: end;
		gap: var(--space-md);
		/* A shared link scrolls to the form, and this keeps the heading above it in view. */
		scroll-margin-top: var(--space-2xl);
	}
	label {
		display: grid;
		gap: var(--space-2xs);
		font-size: var(--text-sm);
		color: var(--color-ink-2);
	}
	.search {
		flex: 0 1 26rem;
		min-width: 0;
	}
	input {
		width: 100%;
		min-height: 44px;
		padding: 0 var(--space-sm);
		border: var(--rule-hair) solid var(--color-muted);
		border-radius: var(--radius-input);
		background: var(--color-paper);
		color: var(--color-ink);
		font-size: var(--text-md);
	}
	form p {
		position: relative;
		/* Room for the longest count, so that the search box keeps its width. */
		flex: none;
		min-width: 4rem;
		min-height: 44px;
		font-variant-numeric: tabular-nums;
		display: flex;
		align-items: center;
		color: var(--color-muted);
	}
	.browser {
		display: grid;
		grid-template-columns: 15rem minmax(0, 1fr);
		grid-template-rows: auto 1fr;
		column-gap: var(--gap-columns);
		margin-top: var(--space-lg);
		/* Lands just past the point where the list of categories sticks, so that the list does not move. */
		scroll-margin-top: calc(-1 * var(--space-lg) - 1px);
	}
	.side {
		grid-area: 1 / 1 / span 2;
	}
	form,
	.results {
		grid-column: 2;
	}
	.results {
		/* A short list must not shorten the page so far that the controls above it move. */
		min-height: 100lvh;
		container-type: inline-size;
	}
	.category {
		margin-block: var(--space-2xl) var(--space-lg);
		font-size: var(--text-2xl);
	}
	.results > section:first-child .category {
		margin-top: var(--space-xl);
	}
	.category a {
		text-decoration: none;
	}
	.category a:hover {
		text-decoration: underline;
	}
	.note {
		margin-top: var(--space-lg);
		color: var(--color-ink-2);
	}
	.ranked {
		margin-top: var(--space-xl);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-md);
	}
	.empty {
		display: grid;
		justify-items: start;
		gap: var(--space-md);
		padding-block: var(--space-2xl);
	}
	/* From here, the page margin has room for the list, the gap and 24px to the edge of the window. */
	@media (min-width: 119rem) {
		.browser {
			margin-left: calc(-15rem - var(--gap-columns));
		}
	}
	/* The chart of releases is decoration, and on a phone it only delays the list. */
	@media (max-width: 40rem) {
		.releases {
			display: none;
		}
	}
	@media (max-width: 60rem) {
		.hero {
			grid-template-columns: minmax(0, 1fr);
			gap: var(--space-xl);
		}
		.catalogue {
			padding-top: var(--space-2xl);
		}
		.browser {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: none;
			scroll-margin-top: 0;
		}
		/* Typing into a box that sticks inside the scroll padding would scroll the page. */
		:global(html:has(.filters)) {
			scroll-padding-top: 0;
		}
		.results :global(:is(a, button, li)) {
			scroll-margin-top: var(--space-3xl);
		}
		.filters {
			position: sticky;
			top: 0;
			z-index: var(--z-sticky);
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: end;
			gap: var(--space-sm);
			margin-inline: calc(-1 * var(--gutter));
			padding: var(--space-xs) var(--gutter);
			border-bottom: var(--rule-hair) solid var(--color-rule);
			background: var(--color-paper);
		}
		.side {
			grid-area: auto;
		}
		form {
			display: block;
			scroll-margin-top: var(--space-xs);
		}
		.search {
			grid-template-columns: minmax(0, 1fr);
		}
		.search span {
			white-space: nowrap;
		}
		/* The count shares the line of the label, above the button for the categories. */
		form p {
			position: absolute;
			top: var(--space-xs);
			right: var(--gutter);
			min-width: 0;
			min-height: 0;
			font-size: var(--text-sm);
		}
		form,
		.results {
			grid-column: auto;
		}
	}
</style>
