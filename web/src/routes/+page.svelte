<script lang="ts">
	import { onMount, tick } from 'svelte';
	import type { PageProps } from './$types';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import JobList from '#lib/components/JobList.svelte';
	import KnownPackage from '#lib/components/KnownPackage.svelte';
	import ReleaseField from '#lib/components/ReleaseField.svelte';
	import SnippetRunner from '#lib/components/SnippetRunner.svelte';
	import { searchJobs } from '#lib/search.ts';
	import { REPOSITORY_URL, SITE_NAME } from '#lib/site.ts';

	let { data }: PageProps = $props();

	let query = $state('');
	let categoryId = $state('');
	let section: HTMLElement;
	let form: HTMLFormElement;
	const results = $derived(searchJobs(data.categories, data.known, query, categoryId));
	const elsewhere = $derived(
		categoryId && results.jobs.length === 0
			? searchJobs(data.categories, data.known, query, '').jobs.length
			: 0
	);
	const count = $derived(results.jobs.length);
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
	 * Filter in place. Without JavaScript, or in a new tab, the link opens the category's page.
	 *
	 * @param event The click on a category link.
	 * @param id The category, or an empty string for all of them.
	 */
	function selectCategory(event: MouseEvent, id: string): void {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		categoryId = id;
		updateAddress();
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
	<ReleaseField releases={data.releases} now={data.updatedAt} />
{/if}

{#snippet categoryLink(id: string, title: string)}
	<li>
		<a
			href={id ? resolve('/categories/[id]', { id }) : resolve('/')}
			aria-current={categoryId === id ? 'true' : undefined}
			onclick={(event) => {
				selectCategory(event, id);
			}}
		>
			{title}
		</a>
	</li>
{/snippet}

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
	<form
		bind:this={form}
		role="search"
		onsubmit={(event) => {
			event.preventDefault();
		}}
	>
		<label class="search">
			<span>Search jobs and packages</span>
			<input type="search" name="q" autocomplete="off" bind:value={query} oninput={updateAddress} />
		</label>
		<p role="status">{count} {count === 1 ? 'job' : 'jobs'}</p>
	</form>

	<nav aria-label="Categories">
		<ul class="categories">
			{@render categoryLink('', 'All categories')}
			{#each data.categories as { id, title } (id)}
				{@render categoryLink(id, title)}
			{/each}
		</ul>
	</nav>

	<div class="results">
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
			{#if results.isApproximate}
				<p class="note">Nothing is spelled exactly like that. These are close matches.</p>
			{/if}
			{#each results.comparisons as comparison (comparison.known.id)}
				<KnownPackage {...comparison} />
			{/each}
			<div class="ranked"><JobList jobs={results.jobs} /></div>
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
			{#if results.suggestions.length > 0 && elsewhere === 0}
				<p class="note">These match part of your search:</p>
				<div class="ranked"><JobList jobs={results.suggestions} /></div>
			{/if}
		{/if}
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
	form {
		display: flex;
		align-items: end;
		gap: var(--space-md);
		margin-top: var(--space-lg);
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
		/* Room for the longest count, so that the search box keeps its width. */
		flex: none;
		min-width: 4rem;
		min-height: 44px;
		font-variant-numeric: tabular-nums;
		display: flex;
		align-items: center;
		color: var(--color-muted);
	}
	.categories {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs);
		margin: var(--space-md) 0 0;
		padding: 0;
		list-style: none;
	}
	.categories a {
		display: flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--space-sm);
		border: var(--rule-hair) solid var(--color-rule-2);
		border-radius: var(--radius-input);
		color: var(--color-ink-2);
		font-size: var(--text-sm);
		text-decoration: none;
		white-space: nowrap;
	}
	.categories a:hover {
		background: var(--color-paper-3);
		color: var(--color-ink);
	}
	.categories a[aria-current] {
		border-color: var(--color-accent);
		background: var(--color-accent-wash);
		color: var(--color-accent-deep);
	}
	@media (forced-colors: active) {
		.categories a[aria-current] {
			text-decoration: underline;
		}
	}
	.results {
		/* A short list must not shorten the page so far that the controls above it move. */
		min-height: 100lvh;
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
	@media (max-width: 40rem) {
		form {
			/* Shows more results, but keeps the box below the scroll padding, or typing would scroll. */
			scroll-margin-top: calc(-1 * var(--space-lg));
		}
		.categories {
			gap: var(--space-2xs);
		}
		.categories a {
			padding: 0 var(--space-xs);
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
	}
</style>
