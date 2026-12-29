<script lang="ts">
	import type { PageProps } from './$types';
	import { resolve } from '$app/paths';
	import Command from '#lib/components/Command.svelte';
	import { SITE_NAME } from '#lib/site.ts';

	let { data }: PageProps = $props();

	const HEADINGS = {
		dependency: 'In the project',
		dev: 'While you develop',
		tool: 'On your computer, for every project'
	};
</script>

<svelte:head>
	<title>Starter stacks | {SITE_NAME}</title>
	<meta
		name="description"
		content="The few Python packages that nearly every project of one kind needs, with one command to install them."
	/>
</svelte:head>

<div class="container page">
	<a href="{resolve('/')}#jobs">All packages</a>
	<h1>Starter stacks</h1>
	<p class="lead">
		The few packages that nearly every project of one kind needs. Add others when you need them.
	</p>
	<p class="before">
		Run the commands in the folder of your project. No project yet?
		<a href={resolve('/start')}>Install uv and create one</a>.
	</p>

	{#each data.stacks as stack (stack.id)}
		<section class="stack" id={stack.id} aria-labelledby="{stack.id}-title">
			<div class="intro">
				<h2 id="{stack.id}-title">{stack.title}</h2>
				<p>{stack.description}</p>
			</div>
			<div class="groups">
				{#each stack.groups as group (group.kind)}
					<div class="group">
						<h3>{HEADINGS[group.kind]}</h3>
						<dl>
							{#each group.items as item (item.package.id)}
								<div>
									<dt>
										<a href={resolve('/packages/[id]', { id: item.package.id })}>
											{item.package.name}
										</a>
									</dt>
									<dd>{item.purpose}</dd>
								</div>
							{/each}
						</dl>
						<Command
							text={group.command}
							name="command for {stack.title}, {HEADINGS[group.kind].toLowerCase()}"
						/>
						{#each group.items as { package: { id, install_note } } (id)}
							{#if install_note}<p>{install_note}</p>{/if}
						{/each}
					</div>
				{/each}
			</div>
		</section>
	{/each}
</div>

<style>
	h1 {
		margin-block: var(--space-lg) var(--space-md);
	}
	.before {
		margin-block: var(--space-md) var(--space-2xl);
		color: var(--color-ink-2);
	}
	.stack {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: var(--space-lg) var(--gap-columns);
		padding-block: var(--space-xl);
		border-top: var(--rule-hair) solid var(--color-rule);
	}
	.intro p {
		margin-top: var(--space-sm);
		max-width: 44ch;
		color: var(--color-ink-2);
	}
	h2 {
		font-size: var(--text-2xl);
	}
	.groups {
		display: grid;
		gap: var(--space-xl);
	}
	.group {
		display: grid;
		gap: var(--space-md);
	}
	dl {
		display: grid;
		gap: var(--space-sm);
		margin: 0;
	}
	dl > div {
		display: grid;
		grid-template-columns: 11rem minmax(0, 1fr);
		gap: 0 var(--space-md);
	}
	dt {
		font-weight: 500;
	}
	dd {
		margin: 0;
		color: var(--color-ink-2);
	}
	@media (max-width: 60rem) {
		.stack {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 40rem) {
		dl > div {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
