<!--
@component
A snippet that can be edited and run in the browser, shown with its recorded output, or shown as an example.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import type { Snippet } from '../data/types';
	import { createMarimoUrl } from '../marimo';
	import type { RunVersion } from '../runner/protocol';
	import { isCodeFragment, readFragment, writeFragment } from '../share';
	import RunFiles from './RunFiles.svelte';
	import { PythonRunner, type RunStatus, type WorkerLike } from '../runner/runner.svelte';

	/** Component properties. */
	interface Props {
		/** Package slug, used in links to the code. */
		id: string;
		/** Package name, used in labels. */
		name: string;
		/** The snippet. */
		snippet: Snippet;
		/** The snippet's code as highlighted, escaped HTML. */
		html: string;
		/** Address of the image the snippet produced earlier. */
		figureUrl?: string | undefined;
		/** What is known about the package's version before a run. */
		version?: RunVersion | undefined;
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

	let { id, name, snippet, html, figureUrl, version, createWorker = startWorker }: Props = $props();

	const runner = new PythonRunner(() => createWorker());
	let draft = $state<string>();
	/** Whether the draft came from the address, in which case the page must not take the focus. */
	let linked = $state(false);
	/** Counts the links opened, because the editor only reads its text when it is created. */
	let opened = $state(0);
	/** A message that is shown until the run moves on. */
	let notice = $state<{ text: string; status: RunStatus }>();
	const code = $derived(draft ?? snippet.code);
	const edited = $derived(code !== snippet.code);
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
		if (notice?.status === runner.status) return notice.text;
		if (runner.status !== 'done' || !runner.versions) return messages[runner.status];
		const { python } = runner.versions;
		const packages = Object.entries(runner.versions.packages).map(([id, used]) => `${id} ${used}`);
		return `Ran in your browser with ${[...packages, `Python ${python}`].join(', ')}.`;
	});
	const versionNote = $derived.by(() => {
		if (!version) return undefined;
		const { requirement, listed, bundled } = version;
		const used = runner.versions?.packages[requirement];
		const reason = bundled
			? 'because it comes with Pyodide, the Python in your browser'
			: 'because it was the newest on PyPI that runs in your browser';
		const shown = used ?? bundled ?? listed;
		if (shown === listed) return undefined;
		return `Run ${used ? 'used' : 'uses'} ${name} ${shown}, not ${listed}, ${reason}.`;
	});
	const showsExpected = $derived(runner.status === 'idle');
	/** The editor uses the same test to choose between the two keys. */
	const shortcut = $derived(
		draft !== undefined && /Mac|iP(hone|[oa]d)/.test(navigator.platform)
			? 'Cmd+Enter'
			: 'Ctrl+Enter'
	);
	const isExample = $derived(runtime.kind === 'example');
	const output = $derived(showsExpected ? snippet.output : runner.output);

	/**
	 * Show a message until the run moves on.
	 *
	 * @param text The message.
	 */
	function notify(text: string): void {
		notice = { text, status: runner.status };
	}

	/** Run the code as currently edited. */
	function run(): void {
		if (runtime.kind !== 'browser') return;
		notice = undefined;
		runner.run({ code, requirements: [...runtime.requirements] });
	}

	/** Open the editor. */
	function edit(): void {
		linked = false;
		draft = snippet.code;
	}

	/** Show the original snippet again and forget earlier runs. */
	function reset(): void {
		draft = undefined;
		notice = undefined;
		runner.reset();
		updateAddress();
	}

	/**
	 * Copy text to the clipboard and say so.
	 *
	 * @param text The text.
	 * @param success Message to show afterwards.
	 */
	async function copy(text: string, success: string): Promise<void> {
		try {
			await navigator.clipboard.writeText(text);
			notify(success);
		} catch {
			notify('Copying is blocked by the browser.');
		}
	}

	/** Copy a link to the package page that opens the edited code. */
	async function copyLink(): Promise<void> {
		const fragment = writeFragment(code);
		if (!fragment) {
			notify('This code is too long for a link.');
			return;
		}
		const { href } = new URL(resolve('/packages/[id]', { id }), location.href);
		await copy(href + fragment, 'Link copied. It contains your code.');
	}

	/** Keep edited code in the address, so that it survives a reload. */
	function updateAddress(): void {
		const fragment = edited ? writeFragment(code) : undefined;
		if (!fragment && !isCodeFragment(location.hash)) return;
		history.replaceState(history.state, '', fragment ?? location.pathname + location.search);
	}

	/** Show the code from the address, without running it. */
	function openLink(): void {
		if (runtime.kind !== 'browser') return;
		const shared = readFragment(location.hash);
		if (shared === undefined) return;
		runner.reset();
		linked = true;
		opened += 1;
		draft = shared ?? undefined;
		notify(
			shared === null
				? 'The code in this link is damaged or too long. This is the original.'
				: 'This code came with the link. Check it before you run it.'
		);
	}

	onMount(openLink);

	$effect(() => {
		if (draft === undefined) return;
		// Browsers limit how often a page may change its address.
		const timer = setTimeout(updateAddress, 400);
		return () => {
			clearTimeout(timer);
		};
	});

	onDestroy(() => {
		runner.dispose();
	});
</script>

<svelte:window onhashchange={openLink} />

{#snippet preview()}
	{#if edited}
		<div class="code"><pre>{code}</pre></div>
	{:else}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by Shiki at build time -->
		<div class="code">{@html html}</div>
	{/if}
{/snippet}

<section class="panel cut" aria-label="{name} snippet">
	{#if draft === undefined}
		{@render preview()}
	{:else}
		{#await import('./CodeEditor.svelte')}
			{@render preview()}
		{:then { default: CodeEditor }}
			{#key opened}
				<CodeEditor
					bind:value={draft}
					label="Edit the {name} snippet"
					focus={!linked}
					onrun={run}
				/>
			{/key}
		{/await}
	{/if}

	<div class="controls">
		{#if runtime.kind === 'browser'}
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
				<button type="button" class="key" onclick={edit}>Edit</button>
			{:else}
				<button type="button" class="key" onclick={reset}>Reset</button>
			{/if}
		{/if}
		<div class="more">
			<button type="button" onclick={() => copy(code, 'Code copied.')}>Copy code</button>
			{#if edited}
				<button type="button" onclick={copyLink}>Copy link</button>
			{/if}
			{#if runtime.kind === 'browser'}
				<a rel="external noreferrer" href={createMarimoUrl(code, runtime.requirements)}>
					Open in marimo
				</a>
			{/if}
		</div>
		<div class="notes">
			<p role="status">{message}</p>
			{#if draft !== undefined}
				<p class="shortcut">{shortcut} runs the code.</p>
			{/if}
			{#if versionNote}
				<p>{versionNote}</p>
			{/if}
			{#if runtime.kind === 'browser'}
				<p>Open in marimo passes this code to another site, marimo.app, and runs it there.</p>
			{/if}
		</div>
	</div>

	<div class="output">
		<p>
			{#if runtime.kind === 'recorded'}Recorded output. {runtime.reason}{:else if runtime.kind === 'example'}Not
				run. {runtime.reason}{:else if !showsExpected}Output{:else if edited}Expected output of the
				original code{:else}Expected output{/if}
		</p>
		{#if !isExample && !(runner.error && !output)}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<pre tabindex="0" aria-label="Output">{output}</pre>
		{/if}
		{#if runner.error}
			<pre class="error" aria-label="Error">{runner.error}</pre>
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
	.notes {
		display: grid;
		flex-basis: 100%;
		gap: var(--space-2xs);
		font-size: var(--text-sm);
		color: var(--color-graphite-muted);
	}
	.notes p {
		max-width: none;
	}
	.notes p:empty {
		margin-bottom: calc(-1 * var(--space-2xs));
	}
	.more {
		display: flex;
		flex-wrap: wrap;
		column-gap: var(--space-md);
	}
	.more > * {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--color-accent-2);
		font: 500 var(--text-sm) / 1 var(--font-display);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.16em;
		white-space: nowrap;
		cursor: pointer;
	}
	.more > :hover {
		color: var(--color-graphite-ink);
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
		background: var(--color-plate);
	}
	.output pre {
		min-height: 2lh;
		margin-top: var(--space-xs);
		overflow-x: auto;
	}
	.output .error {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	@media (hover: none) {
		.shortcut {
			display: none;
		}
	}
</style>
