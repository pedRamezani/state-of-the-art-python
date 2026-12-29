<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { SITE_NAME } from '#lib/site.ts';
</script>

<svelte:head><title>{page.status} | {SITE_NAME}</title></svelte:head>

<div class="container page">
	<h1>{page.status === 404 ? 'This page does not exist' : 'This page could not be shown'}</h1>
	<p class="lead">{page.error?.message}</p>
	<a class="key" href="{resolve('/')}#jobs">See all packages</a>
</div>

<style>
	.page {
		display: grid;
		justify-items: start;
		gap: var(--space-lg);
	}
</style>
