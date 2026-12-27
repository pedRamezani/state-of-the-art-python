<!--
@component
A snippet that can be edited and run in the browser, shown with its recorded output, or shown as an example.
-->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { Snippet } from '../data/types';
	import RunFiles from './RunFiles.svelte';
	import { PythonRunner, type RunStatus, type WorkerLike } from '../runner/runner.svelte';

	/** Component properties. */
	interface Props {
		/** Package name, used in labels. */
		name: string;
		/** The snippet. */
		snippet: Snippet;
		/** The snippet's code as highlighted, escaped HTML. */
		html: string;
		/** Address of the image the snippet produced earlier. */
		figureUrl?: string | undefined;
		/** Creates the background worker. Tests replace it. */
		createWorker?: () => WorkerLike;
	}

	/**
	 * Start the real Pyodide worker.
	 *
	 * @returns A module worker.
	 */
	function startWorker(): WorkerLike {
		return new Worker(new URL('../runner/worker.ts', import.meta.url), { type: 'module' });
	}

	let { name, snippet, html, figureUrl, createWorker = startWorker }: Props = $props();

	const runner = new PythonRunner(() => createWorker());
	let draft = $state<string>();
	const runtime = $derived(snippet.runtime);

	const messages: Record<RunStatus, string> = {
		idle: '',
		loading: 'Loading Python. The first run takes a few seconds.',
		installing: 'Installing packages.',
		running: 'Running.',
		done: '',
		error: 'The code stopped with an error.',
		stopped: 'Stopped.'
	};

	const message = $derived.by(() => {
		if (runner.status !== 'done' || !runner.versions) return messages[runner.status];
		const { python } = runner.versions;
		const packages = Object.entries(runner.versions.packages).map(([id, used]) => `${id} ${used}`);
		return `Ran in your browser with ${[...packages, `Python ${python}`].join(', ')}.`;
	});
	const showsExpected = $derived(runner.status === 'idle');
	const isExample = $derived(runtime.kind === 'example');
	const output = $derived(showsExpected ? snippet.output : runner.output);

	/** Run the code as currently edited. */
	function run(): void {
		if (runtime.kind !== 'browser') return;
		runner.run({ code: draft ?? snippet.code, requirements: [...runtime.requirements] });
	}

	/** Show the original snippet again and forget earlier runs. */
	function reset(): void {
		draft = undefined;
		runner.reset();
	}

	onDestroy(() => {
		runner.dispose();
	});
</script>

<section class="panel cut" aria-label="{name} snippet">
	{#if draft === undefined}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by Shiki at build time -->
		<div class="code">{@html html}</div>
	{:else}
		{#await import('./CodeEditor.svelte')}
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by Shiki at build time -->
			<div class="code">{@html html}</div>
		{:then { default: CodeEditor }}
			<CodeEditor bind:value={draft} label="Edit the {name} snippet" onrun={run} />
		{/await}
	{/if}

	{#if runtime.kind === 'browser'}
		<div class="controls">
			{#if runner.busy}
				<button
					type="button"
					class="key"
					onclick={() => {
						runner.stop();
					}}
				>
					Stop
				</button>
			{:else}
				<button type="button" class="key key--primary" onclick={run}>Run</button>
			{/if}
			{#if draft === undefined}
				<button type="button" class="key" onclick={() => (draft = snippet.code)}>Edit</button>
			{:else}
				<button type="button" class="key" onclick={reset}>Reset</button>
			{/if}
			<p role="status">{message}</p>
		</div>
	{/if}

	<div class="output">
		<p>
			{#if runtime.kind === 'recorded'}Recorded output. {runtime.reason}{:else if runtime.kind === 'example'}Not
				run. {runtime.reason}{:else if showsExpected}Expected output{:else}Output{/if}
		</p>
		{#if !isExample}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<pre tabindex="0" aria-label="Output">{output}</pre>
		{/if}
		{#if figureUrl && snippet.figure && (showsExpected || runtime.kind !== 'browser')}
			<img src={figureUrl} alt={snippet.figure.alt} />
		{/if}
		{#if runner.files.length > 0}
			<RunFiles files={runner.files} />
		{/if}
	</div>
</section>

<style>
	.panel {
		min-width: 0;
		background: var(--color-graphite);
		color: var(--color-graphite-ink);
		overflow: hidden;
	}
	.code :global(pre),
	.output pre {
		margin: 0;
		font: 400 var(--text-sm) / 1.65 var(--font-outlier);
		tab-size: 4;
	}
	.code :global(code) {
		font: inherit;
	}
	.code :global(pre) {
		padding: var(--space-lg);
		overflow-x: auto;
	}
	.panel :focus-visible {
		outline-color: var(--color-accent-2);
		outline-offset: -2px;
	}
	.panel .key:focus-visible {
		outline-offset: 2px;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-sm);
		padding: 0 var(--space-lg) var(--space-lg);
	}
	.controls p {
		flex: 1 1 14rem;
		font-size: var(--text-sm);
		color: var(--color-graphite-muted);
	}
	.output {
		padding: var(--space-md) var(--space-lg) var(--space-lg);
		background: var(--color-graphite-2);
	}
	.output > p {
		font-size: var(--text-sm);
		color: var(--color-graphite-muted);
	}
	.output img {
		width: 100%;
		margin-top: var(--space-md);
		padding: var(--space-sm);
		border-radius: var(--radius-input);
		background: var(--color-paper);
	}
	.output pre {
		min-height: 2lh;
		margin-top: var(--space-xs);
		overflow-x: auto;
	}
</style>
