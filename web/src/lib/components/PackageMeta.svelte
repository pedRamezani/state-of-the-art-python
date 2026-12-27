<!--
@component
Latest version, release date, stars and origin of a package in one line.
-->
<script lang="ts">
	import type { PackageSummary } from '../catalog';
	import { formatDate, formatStars } from '../format';

	/** Component properties. */
	interface Props {
		/** The package. */
		item: PackageSummary;
	}

	let { item }: Props = $props();
</script>

{#if item.metadata}
	<dl>
		<div>
			<dt>Version</dt>
			<dd>{item.metadata.version}</dd>
		</div>
		<div>
			<dt>Released</dt>
			<dd>
				<time datetime={item.metadata.released_at}>{formatDate(item.metadata.released_at)}</time>
			</dd>
		</div>
		{#if item.metadata.stars !== null}
			<div>
				<dt>Stars</dt>
				<dd>{formatStars(item.metadata.stars)}</dd>
			</div>
		{/if}
		{#if item.built_with.length > 0}
			<div>
				<dt>Built with</dt>
				<dd>{item.built_with.join(', ')}</dd>
			</div>
		{/if}
	</dl>
{:else if item.stdlib}
	<p class="note">Part of Python, nothing to install.</p>
{:else}
	<p class="note">Release data is not available yet.</p>
{/if}

<style>
	dl {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs) var(--space-lg);
		margin: 0;
		font-size: var(--text-sm);
	}
	dt {
		color: var(--color-muted);
	}
	dd {
		margin: 0;
		font-variant-numeric: tabular-nums;
	}
	.note {
		font-size: var(--text-sm);
		color: var(--color-muted);
	}
</style>
