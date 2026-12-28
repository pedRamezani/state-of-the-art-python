<!--
@component
Compares a well-known package that is not in the catalog with our pick.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Comparison } from '../search';

	let { known, pick }: Comparison = $props();
</script>

<article>
	<div>
		<h3>Already using {known.name}?</h3>
		{#if known.note}<p>{known.note}</p>{/if}
	</div>
	<div>
		<h4>
			Switch to <a href={resolve('/packages/[id]', { id: pick.id })}>{pick.name}</a>
		</h4>
		<p>{known.switch}</p>
	</div>
	<div>
		<h4>Stay with {known.name}</h4>
		<p>{known.stay}</p>
	</div>
</article>

<style>
	article {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--space-md) var(--gap-columns);
		margin-top: var(--space-xl);
		padding: var(--space-lg);
		border-radius: var(--radius-card);
		background: var(--color-accent-wash);
	}
	h4 {
		margin: 0;
		font: 500 var(--text-md) / 1.4 var(--font-body);
	}
	p {
		margin-top: var(--space-xs);
		color: var(--color-ink-2);
	}
	@container (width < 45rem) {
		article {
			grid-template-columns: minmax(0, 1fr);
			padding: var(--space-md);
		}
	}
</style>
