<!--
@component
Commands that install a package, with a choice of installer and a copy button.
-->
<script lang="ts">
	import type { InstallCommand } from '../data/types';

	/** Component properties. */
	interface Props {
		/** The commands, the recommended one first. */
		commands: InstallCommand[];
	}

	let { commands }: Props = $props();
	let selected = $state(0);
	let status = $state('');
	const current = $derived(commands[selected] ?? commands[0]);

	/** Copy the visible command. */
	async function copy(): Promise<void> {
		try {
			await navigator.clipboard.writeText(current?.command ?? '');
			status = 'Copied.';
		} catch {
			status = 'Copying is blocked. Select the text instead.';
		}
	}
</script>

{#if current}
	<section class="install" aria-label="Install">
		<div class="options" role="group" aria-label="Installer">
			{#each commands as { label }, index (label)}
				<button
					type="button"
					aria-pressed={index === selected}
					onclick={() => {
						selected = index;
						status = '';
					}}
				>
					{label}
				</button>
			{/each}
		</div>
		<div class="command cut">
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<pre tabindex="0" aria-label="Command">{current.command}</pre>
			<button type="button" class="key" onclick={copy}>Copy</button>
		</div>
		<p role="status">{status}</p>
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
	.command {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--space-sm);
		width: 100%;
		padding: var(--space-sm) var(--space-md);
		background: var(--color-paper-2);
	}
	pre {
		margin: 0;
		overflow-x: auto;
		font: 400 var(--text-sm) / 1.65 var(--font-outlier);
	}
	p {
		min-height: 1lh;
		font-size: var(--text-sm);
		color: var(--color-ink-2);
	}
</style>
