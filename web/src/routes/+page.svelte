<script lang="ts">
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';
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

<section id="jobs" class="container catalogue" aria-labelledby="jobs-title">
	<h2 id="jobs-title">What do you need to do?</h2>
	<p class="caveat">
		The picks are opinions and a starting point. Your project may need something else.
	</p>
	<form
		role="search"
		onsubmit={(event) => {
			event.preventDefault();
		}}
	>
		<label class="search">
			<span>Search jobs and packages</span>
			<input type="search" name="q" autocomplete="off" bind:value={query} oninput={updateAddress} />
		</label>
		<label>
			<span>Category</span>
			<select name="category" bind:value={categoryId} onchange={updateAddress}>
				<option value="">All categories</option>
				{#each data.categories as category (category.id)}
					<option value={category.id}>{category.title}</option>
				{/each}
			</select>
		</label>
		<p role="status">{count} {count === 1 ? 'job' : 'jobs'}</p>
	</form>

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
	.caveat {
		margin-top: var(--space-sm);
		color: var(--color-ink-2);
	}
	form {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: var(--space-md);
		margin-top: var(--space-lg);
	}
	label {
		display: grid;
		gap: var(--space-2xs);
		font-size: var(--text-sm);
		color: var(--color-ink-2);
	}
	.search {
		flex: 0 1 26rem;
	}
	input,
	select {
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
		min-height: 44px;
		display: flex;
		align-items: center;
		color: var(--color-muted);
	}
	.category {
		margin-block: var(--space-2xl) var(--space-lg);
		font-size: var(--text-2xl);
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
