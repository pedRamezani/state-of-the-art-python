<!--
@component
Says which version a run uses when it is not the listed one, with the reason behind a button.
-->
<script lang="ts">
	import type { RunVersion } from '../runner/protocol';

	/** Component properties. */
	interface Props {
		/** Package name. */
		name: string;
		/** What is known before a run. */
		version: RunVersion;
		/** Version that the last run used. */
		used?: string | undefined;
	}

	let { name, version, used }: Props = $props();
	const id = $props.id();
	let open = $state(false);
	const shown = $derived(used ?? version.bundled ?? version.listed);
	const docs = $derived(`https://pyodide.org/en/${version.pyodide}/`);
</script>

{#if shown !== version.listed}
	<div>
		<p>
			Run {used ? 'used' : 'uses'}
			<a rel="external" href="{version.project}{shown}/">{name} {shown}</a>, not
			<a rel="external" href="{version.project}{version.listed}/">{version.listed}</a>.
			<button
				type="button"
				aria-expanded={open}
				aria-controls="{id}-reason"
				onclick={() => (open = !open)}
			>
				Why?
			</button>
		</p>
		<p id="{id}-reason" hidden={!open}>
			{#if shown === version.bundled}
				It is the version that comes with
				<a rel="external" href={docs}>Pyodide {version.pyodide}</a>, the Python in your browser. See
			{:else}
				{name} does not come with
				<a rel="external" href={docs}>Pyodide {version.pyodide}</a>, the Python in your browser. The
				run took the newest version from PyPI that works there. See
			{/if}
			<a rel="external" href="{docs}usage/packages-in-pyodide.html">the packages that do</a>.
		</p>
	</div>
{/if}

<style>
	div {
		font-size: var(--text-sm);
		color: var(--color-graphite-muted);
	}
	a,
	button {
		color: var(--color-graphite-ink);
	}
	button {
		position: relative;
		padding: 0;
		border: 0;
		background: none;
		text-decoration: underline dotted;
		text-underline-offset: 0.16em;
		cursor: pointer;
	}
	/* A larger area to tap, without making the line taller. */
	button::before {
		content: '';
		position: absolute;
		inset: -12px -8px;
	}
	button:hover {
		color: var(--color-accent-2);
	}
	p + p {
		margin-top: var(--space-2xs);
	}
</style>
