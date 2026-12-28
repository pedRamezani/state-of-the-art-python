<script lang="ts">
	import type { PageProps } from './$types';
	import DocsIcon from '~icons/lucide/book-open';
	import GithubIcon from '~icons/simple-icons/github';
	import PypiIcon from '~icons/file-icons/pypi';
	import { resolve } from '$app/paths';
	import InstallCommand from '#lib/components/InstallCommand.svelte';
	import PackageMeta from '#lib/components/PackageMeta.svelte';
	import SnippetRunner from '#lib/components/SnippetRunner.svelte';
	import { formatDate } from '#lib/format.ts';
	import { SITE_NAME } from '#lib/site.ts';

	let { data }: PageProps = $props();
	const item = $derived(data.item);
</script>

<svelte:head>
	<title>{item.name} | {SITE_NAME}</title>
	<meta name="description" content={item.summary} />
</svelte:head>

<div class="container page layout">
	<div class="about">
		<a href={resolve('/')}>All jobs</a>
		<h1>{item.name}</h1>
		<p class="lead">{item.summary}</p>
		<ul class="links">
			<li>
				<a rel="external" href={item.docs_url}><DocsIcon aria-hidden="true" /><span>Docs</span></a>
			</li>
			{#if item.github_url}
				<li>
					<a rel="external" href={item.github_url}>
						<GithubIcon aria-hidden="true" /><span>GitHub</span>
					</a>
				</li>
			{/if}
			{#if item.pypi_url}
				<li>
					<a rel="external" href={item.pypi_url}>
						<PypiIcon aria-hidden="true" /><span>PyPI</span>
					</a>
				</li>
			{/if}
		</ul>
		<InstallCommand commands={item.install} />
		{#if item.install_note}<p>{item.install_note}</p>{/if}
		<PackageMeta {item} withLicense />
		{#if item.metadata?.requires_python}
			<p class="python">Needs Python {item.metadata.requires_python}</p>
		{/if}

		<h2>Good for</h2>
		<ul class="uses">
			{#each data.uses as use (use.job.id)}
				<li>
					<a href="{resolve('/categories/[id]', { id: use.categoryId })}#{use.job.id}">
						{use.job.title}
					</a>
					<p>
						{#if !use.isPick}
							An alternative to
							{#each use.job.picks as pick, index (pick.id)}
								{index > 0 ? ' or ' : ''}<a href={resolve('/packages/[id]', { id: pick.id })}>
									{pick.name}
								</a>{/each}.
						{:else if use.job.picks.length > 1}One of two picks.{:else}Our pick.{/if}
						{use.reason}
					</p>
					<p class="reviewed">
						Reviewed <time datetime={use.job.reviewed}>{formatDate(use.job.reviewed)}</time>
					</p>
				</li>
			{/each}
		</ul>

		{#if data.companions.length > 0}
			<h2>Works well with</h2>
			<ul class="companions">
				{#each data.companions as companion (companion.id)}
					<li>
						<a href={resolve('/packages/[id]', { id: companion.id })}>{companion.name}</a>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
	{#key item.id}
		<SnippetRunner
			id={item.id}
			name={item.name}
			snippet={item.snippet}
			html={data.html}
			figureUrl={data.figureUrl}
			version={data.version}
		/>
	{/key}
</div>

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		align-items: start;
		gap: var(--gap-columns);
	}
	.about {
		display: grid;
		justify-items: start;
		gap: var(--space-lg);
	}
	h2 {
		margin-top: var(--space-md);
		font-size: var(--text-2xl);
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--space-lg);
	}
	.links a {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		min-height: 44px;
		font-weight: 500;
		text-decoration: none;
	}
	.links span {
		text-decoration: underline;
		text-decoration-color: var(--color-rule-2);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.16em;
	}
	.links a:hover span {
		text-decoration-color: var(--color-accent);
	}
	.python {
		font-size: var(--text-sm);
		color: var(--color-ink-2);
	}
	.companions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs) var(--space-lg);
	}
	.companions a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.uses {
		display: grid;
		gap: var(--space-md);
	}
	.uses a {
		font-weight: 500;
	}
	.uses p {
		color: var(--color-ink-2);
	}
	.uses .reviewed {
		font-size: var(--text-sm);
		color: var(--color-muted);
	}
	@media (max-width: 60rem) {
		.layout {
			grid-template-columns: minmax(0, 1fr);
			gap: var(--space-xl);
		}
	}
</style>
