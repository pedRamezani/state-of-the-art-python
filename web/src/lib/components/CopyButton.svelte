<!--
@component
An icon button that copies text. A checkmark and a short message confirm it.
-->
<script lang="ts">
	import { onDestroy, type Snippet } from 'svelte';
	import CheckIcon from '~icons/lucide/check';
	import CopyIcon from '~icons/lucide/copy';

	/** Component properties. */
	interface Props {
		/** What the button does, such as `Copy code`. */
		label: string;
		/** Returns the text, or `undefined` if there is none to copy. */
		text: () => string | undefined;
		/** Message after copying. */
		done?: string;
		/** Message when there is no text to copy. */
		problem?: string;
		/** Icon to show instead of the copy icon. */
		icon?: Snippet;
	}

	let {
		label,
		text,
		done = 'Copied',
		problem = 'There is nothing to copy.',
		icon
	}: Props = $props();
	let copied = $state(false);
	let message = $state('');
	let timer: ReturnType<typeof setTimeout> | undefined;

	/** Go back to the normal icon. */
	function clear(): void {
		clearTimeout(timer);
		copied = false;
		message = '';
	}

	/** Copy the text and show for a moment how it went. */
	async function copy(): Promise<void> {
		const value = text();
		if (value === undefined) {
			copied = false;
			message = problem;
		} else {
			try {
				await navigator.clipboard.writeText(value);
				copied = true;
				message = done;
			} catch {
				copied = false;
				message = 'Copying is blocked by the browser.';
			}
		}
		clearTimeout(timer);
		timer = setTimeout(clear, copied ? 2_500 : 8_000);
	}

	onDestroy(clear);
</script>

<!-- Clearing early keeps the messages of two buttons from overlapping. -->
<svelte:window onpointerdown={clear} />

<span class="copy">
	<button type="button" aria-label={label} title={label} onclick={copy} onblur={clear}>
		{#if copied}
			<CheckIcon aria-hidden="true" />
		{:else if icon}
			{@render icon()}
		{:else}
			<CopyIcon aria-hidden="true" />
		{/if}
	</button>
	<span class="message" role="status">{message}</span>
</span>

<style>
	.copy {
		position: relative;
		display: inline-flex;
	}
	button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--radius-input);
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	button:hover {
		background: color-mix(in oklab, currentColor 12%, transparent);
	}
	button:active {
		transform: translateY(1px);
	}
	.message {
		position: absolute;
		top: 100%;
		right: 0;
		z-index: var(--z-raised);
		padding: var(--space-2xs) var(--space-xs);
		border-radius: var(--radius-input);
		background: var(--color-key-face);
		color: var(--color-ink);
		box-shadow: var(--shadow-key);
		font-size: var(--text-sm);
		white-space: nowrap;
	}
	.message:empty {
		padding: 0;
		box-shadow: none;
	}
</style>
