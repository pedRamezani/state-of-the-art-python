<!--
@component
Files written by a run: charts are shown, and everything can be downloaded.
-->
<script lang="ts">
	import { createFileUrl, formatSize, viewOf } from '../files';
	import type { RunFile } from '../runner/protocol';

	/** Component properties. */
	interface Props {
		/** The files. */
		files: RunFile[];
	}

	let { files }: Props = $props();
	const decoder = new TextDecoder();
	const items = $derived(
		files.map((file) => ({ ...file, url: createFileUrl(file), view: viewOf(file.name) }))
	);

	$effect(() => {
		const urls = items.map(({ url }) => url);
		return () => {
			urls.forEach((url) => {
				URL.revokeObjectURL(url);
			});
		};
	});
</script>

{#each items as { name, url, view, data } (url)}
	{#if view === 'image'}
		<img src={url} alt="Chart in {name}" />
	{:else if view === 'page'}
		<!-- The sandbox lets the chart's scripts run without access to this site. -->
		<iframe title="Chart in {name}" srcdoc={decoder.decode(data)} sandbox="allow-scripts"></iframe>
	{/if}
{/each}
<p>Files the code wrote</p>
<ul>
	{#each items as { name, url, data } (url)}
		<li>
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- a temporary blob address -->
			<a href={url} download={name.split('/').at(-1)}>Download {name}</a>
			{formatSize(data.length)}
		</li>
	{/each}
</ul>

<style>
	img,
	iframe {
		width: 100%;
		margin-top: var(--space-md);
		border: 0;
		border-radius: var(--radius-input);
		background: var(--color-plate);
	}
	img {
		padding: var(--space-sm);
	}
	iframe {
		display: block;
		height: 23rem;
	}
	p {
		margin-top: var(--space-md);
		font-size: var(--text-sm);
		color: var(--color-graphite-muted);
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
		color: var(--color-graphite-muted);
	}
	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-right: var(--space-xs);
		color: var(--color-accent-2);
	}
</style>
