<!--
@component
Commands that install a package, with a choice of installer and a copy button.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { InstallCommand } from '../data/types';
	import Command from './Command.svelte';
	import { chooseInstaller, findInstaller, restoreInstallers } from '../installer.svelte';

	/** Component properties. */
	interface Props {
		/** The commands, the recommended one first. */
		commands: InstallCommand[];
	}

	let { commands }: Props = $props();
	const current = $derived(findInstaller(commands));

	// The page is built without the reader's choice, so it is applied once the page is running.
	onMount(restoreInstallers);
</script>

{#if current}
	<section class="install" aria-label="Install">
		<div class="options" role="group" aria-label="Installer">
			{#each commands as { label } (label)}
				<button
					type="button"
					aria-pressed={label === current.label}
					onclick={() => {
						chooseInstaller(label);
					}}
				>
					{label}
				</button>
			{/each}
		</div>
		<Command text={current.command} />
	</section>
{/if}

<style>
	.install {
		display: grid;
		justify-items: start;
		gap: var(--space-xs);
		width: 100%;
		min-width: 0;
	}
	.options {
		display: flex;
		padding: var(--space-3xs);
		border-radius: var(--radius-input);
		background: var(--color-paper-3);
	}
	.options button {
		min-height: 44px;
		padding: 0 var(--space-md);
		border: 0;
		border-radius: var(--radius-input);
		background: transparent;
		color: var(--color-ink-2);
		font: 500 var(--text-sm) / 1 var(--font-display);
		cursor: pointer;
	}
	.options button:hover {
		color: var(--color-ink);
	}
	.options button[aria-pressed='true'] {
		background: var(--color-key-face);
		color: var(--color-ink);
		box-shadow: var(--shadow-card);
	}
</style>
