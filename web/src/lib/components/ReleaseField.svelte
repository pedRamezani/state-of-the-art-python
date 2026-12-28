<!--
@component
A band of characters that is denser near the days on which packages published their latest version.
-->
<script lang="ts">
	import { drawField } from '../field';

	/** Component properties. */
	interface Props {
		/** Release timestamps in ISO 8601 format. */
		releases: string[];
		/** Timestamp at the right edge. */
		now: string;
	}

	let { releases, now }: Props = $props();
	const rows = $derived(drawField(releases, now, 180, 6));
</script>

<figure>
	<div class="field" aria-hidden="true">
		{#each rows as runs, row (row)}
			<div class="row">
				{#each runs as run, index (index)}<span class="level-{run.level}">{run.text}</span>{/each}
			</div>
		{/each}
	</div>
	<figcaption class="container">
		<span>One year of releases: denser where a listed package published its latest version.</span>
		<span>Today</span>
	</figcaption>
</figure>

<style>
	figure {
		margin: 0;
		border-block: var(--rule-hair) solid var(--color-rule);
		padding-block: var(--space-sm);
	}
	.field {
		max-width: var(--container);
		margin-inline: auto;
		padding-inline: var(--gutter);
		overflow: hidden;
		display: grid;
		justify-content: end;
		font-family: var(--font-outlier);
		font-size: var(--text-xs);
		line-height: var(--cell-h);
	}
	.row {
		white-space: pre;
	}
	.level-1 {
		color: var(--color-glyph-2);
	}
	.level-2 {
		color: var(--color-glyph-3);
	}
	.level-3 {
		color: var(--color-glyph-4);
	}
	.level-4 {
		color: var(--color-accent-deep);
	}
	figcaption {
		display: flex;
		justify-content: space-between;
		gap: var(--space-md);
		margin-top: var(--space-xs);
		font-size: var(--text-sm);
		color: var(--color-muted);
	}
	/* The chart is decoration, and on a phone it only delays what follows. */
	@media (max-width: 40rem) {
		figure {
			display: none;
		}
	}
</style>
