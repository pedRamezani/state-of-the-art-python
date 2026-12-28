<!--
@component
Latest version, release date, stars and origin of a package in one line, and on its own page its license.
-->
<script lang="ts">
	import type { PackageSummary } from '../catalog';
	import { formatDate, formatStars } from '../format';

	/** Component properties. */
	interface Props {
		/** The package. */
		item: PackageSummary;
		/** Whether to include the license, with any terms its name does not cover. */
		withLicense?: boolean;
	}

	let { item, withLicense = false }: Props = $props();
	const license = $derived(withLicense ? item.license : null);
</script>

{#if item.metadata}
	<dl>
		{#if item.metadata.status}
			<div>
				<dt>Status</dt>
				<dd class="ended">
					{item.metadata.status === 'archived' ? 'Archived on GitHub' : 'Declared inactive'}
				</dd>
			</div>
		{/if}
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
		{#if license}
			<div>
				<dt>Licence</dt>
				<dd>
					{#if license.name && license.url && !license.note}
						<a rel="external" href={license.url}>{license.name}</a>
					{:else}
						{license.name ?? 'Not clearly stated'}
					{/if}
				</dd>
			</div>
		{/if}
	</dl>
	{#if license?.note}
		<p class="terms">
			{license.note}
			{#if license.url}<a rel="external" href={license.url}>Read the terms</a>{/if}
		</p>
	{/if}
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
	.ended {
		color: var(--color-error);
		font-weight: 500;
	}
	.terms {
		max-width: 65ch;
		font-size: var(--text-sm);
		color: var(--color-ink-2);
	}
	.note {
		font-size: var(--text-sm);
		color: var(--color-muted);
	}
</style>
