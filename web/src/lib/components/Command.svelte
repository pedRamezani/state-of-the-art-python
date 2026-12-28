<!--
@component
Text to paste into a terminal or a file, with a copy button.
-->
<script lang="ts">
	import CopyButton from './CopyButton.svelte';

	/** Component properties. */
	interface Props {
		/** The text, possibly several lines. */
		text: string;
		/** What the text is, which tells several of them on one page apart. */
		name?: string;
	}

	let { text, name = 'command' }: Props = $props();
</script>

<div class="command cut">
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<pre
		class="slim-scroll"
		tabindex="0"
		aria-label={name.charAt(0).toUpperCase() + name.slice(1)}>{text}</pre>
	<CopyButton label="Copy {name}" text={() => text} />
</div>

<style>
	.command {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--space-sm);
		width: 100%;
		min-width: 0;
		padding: var(--space-sm) var(--space-md);
		background: var(--color-paper-2);
	}
	pre {
		margin: 0;
		font: 400 var(--text-sm) / 1.65 var(--font-outlier);
	}
</style>
