<!--
@component
Jobs with their pick, the reason and the alternatives. Each title links to the page of the job.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ResolvedJob } from '../catalog';
	import PackageMeta from './PackageMeta.svelte';

	/** Component properties. */
	interface Props {
		/** The jobs to show. */
		jobs: ResolvedJob[];
	}

	let { jobs }: Props = $props();
</script>

<ul class="jobs">
	{#each jobs as job (job.id)}
		<li id={job.id}>
			<div class="task">
				<h3><a href={resolve('/jobs/[id]', { id: job.id })}>{job.title}</a></h3>
				<p class="reason">{job.reason}</p>
			</div>
			<div class="picks">
				{#each job.picks as pick (pick.id)}
					<div class="pick">
						<a class="name" href={resolve('/packages/[id]', { id: pick.id })}>{pick.name}</a>
						{#if pick.when}<p class="when">{pick.when}</p>{/if}
						<PackageMeta item={pick} />
					</div>
				{/each}
			</div>
			{#if job.alternatives.length > 0}
				<div class="alternatives">
					<p class="label">Consider instead</p>
					<ul>
						{#each job.alternatives as alternative (alternative.package.id)}
							<li>
								<a href={resolve('/packages/[id]', { id: alternative.package.id })}>
									{alternative.package.name}
								</a>
								<span>{alternative.when}</span>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		</li>
	{/each}
</ul>

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.jobs {
		container: jobs / inline-size;
	}
	.jobs > li {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-md) var(--gap-columns);
		padding-block: var(--space-lg);
		border-top: var(--rule-hair) solid var(--color-rule);
	}
	.reason {
		margin-top: var(--space-xs);
		max-width: 44ch;
		color: var(--color-ink-2);
	}
	.picks {
		container: picks / inline-size;
		display: grid;
		align-content: start;
		gap: var(--space-lg);
	}
	.pick {
		display: grid;
		gap: var(--space-sm);
	}
	.name {
		justify-self: start;
		font: 600 var(--text-3xl) / 1 var(--font-display);
		letter-spacing: var(--tracking-display);
		color: var(--color-accent);
		text-decoration: none;
	}
	.name:hover {
		text-decoration: underline;
	}
	.when {
		font-weight: 500;
	}
	.label {
		font-size: var(--text-sm);
		color: var(--color-muted);
	}
	.alternatives li {
		margin-top: var(--space-xs);
	}
	.alternatives a {
		font-weight: 500;
	}
	.alternatives span {
		display: block;
		font-size: var(--text-sm);
		color: var(--color-ink-2);
	}
	/* On a phone, these numbers would double the length of the list. The job's page has them. */
	@container jobs (width < 36rem) {
		.pick :global(dl:not(:has(.ended))) {
			display: none;
		}
	}
	@container jobs (width >= 36rem) {
		.jobs > li {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: var(--space-lg) var(--gap-columns);
			padding-block: var(--space-xl);
		}
		.task:has(~ .alternatives) {
			grid-row: span 2;
		}
		.alternatives {
			grid-column: 2;
		}
	}
	@container jobs (width >= 54rem) {
		.jobs > li {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.task:has(~ .alternatives) {
			grid-row: auto;
		}
		.alternatives {
			grid-column: 3;
		}
	}
</style>
