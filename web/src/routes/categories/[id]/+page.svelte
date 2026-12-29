<script lang="ts">
	import type { PageProps } from './$types';
	import { resolve } from '$app/paths';
	import JobList from '#lib/components/JobList.svelte';
	import { SITE_NAME } from '#lib/site.ts';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.category.title} | {SITE_NAME}</title>
	<meta name="description" content={data.category.description} />
</svelte:head>

<div class="container page">
	<a href="{resolve('/')}#jobs">All packages</a>
	<h1>{data.category.title}</h1>
	<p class="lead">{data.category.description}</p>
	<h2 class="visually-hidden">Jobs</h2>
	<JobList jobs={data.category.jobs} />
	<nav aria-labelledby="others">
		<!-- Closed at first, because the names together are longer than some lists of jobs. -->
		<details>
			<summary><h2 id="others">Other categories</h2></summary>
			<ul>
				{#each data.others as { id, title } (id)}
					<li><a href={resolve('/categories/[id]', { id })}>{title}</a></li>
				{/each}
			</ul>
		</details>
	</nav>
</div>

<style>
	h1 {
		overflow-wrap: break-word;
		min-width: 0;
		margin-block: var(--space-lg) var(--space-md);
	}
	nav {
		padding-top: var(--space-xl);
		border-top: var(--rule-hair) solid var(--color-rule);
	}
	details:not([open]) ul {
		display: none;
	}
	summary {
		width: fit-content;
		min-height: 44px;
		cursor: pointer;
	}
	#others {
		display: inline;
		font-size: var(--text-2xl);
	}
	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--space-lg);
		margin: var(--space-sm) 0 0;
		padding: 0;
		list-style: none;
	}
	li a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.lead {
		margin-bottom: var(--space-2xl);
	}
</style>
