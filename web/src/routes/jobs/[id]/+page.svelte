<script lang="ts">
	import type { PageProps } from './$types';
	import { resolve } from '$app/paths';
	import CodeExample from '#lib/components/CodeExample.svelte';
	import PackageMeta from '#lib/components/PackageMeta.svelte';
	import { formatDate, joinNames } from '#lib/format.ts';
	import { SITE_NAME } from '#lib/site.ts';

	let { data }: PageProps = $props();
	const job = $derived(data.job);
	const options = $derived([
		...job.picks.map((item) => ({
			item,
			role: job.picks.length > 1 ? 'One of two picks' : 'Our pick',
			when: item.when
		})),
		...job.alternatives.map((alternative) => ({
			item: alternative.package,
			role: 'Consider instead',
			when: alternative.when
		}))
	]);
	const picks = $derived(job.picks.map(({ name }) => name));
	const others = $derived(job.alternatives.map((alternative) => alternative.package.name));
	const description = $derived(
		[
			picks.length > 1 ? `Our picks are ${joinNames(picks, 'and')}.` : `Our pick is ${picks[0]}.`,
			job.reason,
			others.length > 0 && `Compared with ${joinNames(others, 'and')}.`
		]
			.filter(Boolean)
			.join(' ')
	);
</script>

<svelte:head>
	<title>{job.title}: {joinNames(picks, 'or')} | {SITE_NAME}</title>
	<meta name="description" content={description} />
</svelte:head>

<div class={['container', 'page', options.length === 1 && 'single']}>
	<div class="intro">
		<a href={resolve('/categories/[id]', { id: data.category.id })}>{data.category.title}</a>
		<h1>{job.title}</h1>
		<p class="lead">{job.reason}</p>
		<p class="reviewed">
			Reviewed <time datetime={job.reviewed}>{formatDate(job.reviewed)}</time>
		</p>
	</div>

	<!-- Four packages make two rows of two. -->
	<ul class="options" style:--columns={options.length === 4 ? 2 : options.length}>
		{#each options as { item, role, when } (item.id)}
			<li>
				<p class="role">{role}</p>
				<h2><a href={resolve('/packages/[id]', { id: item.id })}>{item.name}</a></h2>
				{#if when}<p class="when">{when}</p>{/if}
				<p class="summary">{item.summary}</p>
				<PackageMeta {item} withLicense />
			</li>
		{/each}
	</ul>

	<section aria-labelledby="code">
		<h2 id="code" class={[options.length === 1 && 'visually-hidden']}>Code</h2>
		{#if options.length > 1}
			<p class="caveat">Each example introduces its package, so their tasks can differ.</p>
		{/if}
		<div class="examples">
			{#each data.examples as example (example.id)}
				<CodeExample {...example} />
			{/each}
		</div>
	</section>
</div>

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-2xl) var(--gap-columns);
	}
	.intro {
		display: grid;
		justify-items: start;
		gap: var(--space-lg);
	}
	.reviewed,
	.role {
		font-size: var(--text-sm);
		color: var(--color-muted);
	}
	.options {
		display: grid;
		gap: var(--space-xl) var(--gap-columns);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.options li {
		display: grid;
		align-content: start;
		gap: var(--space-sm);
		min-width: 0;
		padding-top: var(--space-lg);
		border-top: var(--rule-hair) solid var(--color-rule);
	}
	.options h2 {
		font-size: var(--text-3xl);
		line-height: 1;
	}
	.options a {
		color: var(--color-accent);
		text-decoration: none;
	}
	.options a:hover {
		text-decoration: underline;
	}
	.when {
		font-weight: 500;
	}
	.summary,
	.caveat {
		color: var(--color-ink-2);
	}
	#code:not(.visually-hidden) {
		font-size: var(--text-2xl);
	}
	.caveat {
		margin-top: var(--space-xs);
	}
	.examples {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--gap-columns);
	}
	.caveat + .examples {
		margin-top: var(--space-lg);
	}
	@media (min-width: 48rem) {
		.options {
			grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		}
	}
	@media (min-width: 60rem) {
		.page:not(.single) .examples {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.single {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			grid-template-rows: auto 1fr;
			row-gap: var(--space-xl);
		}
		.single section {
			grid-area: 1 / 2 / span 2;
		}
	}
</style>
