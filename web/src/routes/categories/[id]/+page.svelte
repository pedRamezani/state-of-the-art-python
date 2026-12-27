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
	<a href={resolve('/')}>All jobs</a>
	<h1>{data.category.title}</h1>
	<p class="lead">{data.category.description}</p>
	<h2 class="visually-hidden">Jobs</h2>
	<JobList jobs={data.category.jobs} />
</div>

<style>
	h1 {
		overflow-wrap: break-word;
		min-width: 0;
		margin-block: var(--space-lg) var(--space-md);
	}
	.lead {
		margin-bottom: var(--space-2xl);
	}
</style>
