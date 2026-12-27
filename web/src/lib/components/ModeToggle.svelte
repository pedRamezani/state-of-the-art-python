<!--
@component
Switches between light and dark mode.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { chooseMode, currentMode, watchSystemMode, type Mode } from '../mode';

	let mode = $state<Mode>('light');

	/** Read the mode from the page. */
	function refresh(): void {
		mode = currentMode();
	}

	onMount(() => {
		refresh();
		return watchSystemMode(refresh);
	});
</script>

<button
	type="button"
	aria-label="Dark mode"
	aria-pressed={mode === 'dark'}
	title={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
	onclick={() => {
		chooseMode(mode === 'dark' ? 'light' : 'dark');
		refresh();
	}}
>
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<path class="moon" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
		<g class="sun">
			<circle cx="12" cy="12" r="4" />
			<path
				d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1l2.1-2.1M17 7l2.1-2.1"
			/>
		</g>
	</svg>
</button>

<style>
	button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--radius-input);
		background: transparent;
		color: var(--color-ink);
		cursor: pointer;
	}
	button:hover {
		background: var(--color-paper-3);
	}
	svg {
		width: 22px;
		height: 22px;
		fill: none;
		stroke-width: 1.75;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	/* Colours pick the icon, so that the right one shows before scripts run. */
	.moon {
		stroke: light-dark(var(--color-ink), transparent);
	}
	.sun {
		stroke: light-dark(transparent, var(--color-ink));
	}
</style>
