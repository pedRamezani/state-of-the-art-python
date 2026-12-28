<!--
@component
A snippet that can be edited and run in the browser, shown with its recorded output, or shown as an example.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import CommandIcon from '~icons/lucide/command';
	import EnterIcon from '~icons/lucide/corner-down-left';
	import ExternalIcon from '~icons/lucide/external-link';
	import ShareIcon from '~icons/lucide/share-2';
	import { resolve } from '$app/paths';
	import type { Snippet } from '../data/types';
	import { isMac } from '../keyboard';
	import { createMarimoUrl } from '../marimo';
	import type { RunVersion } from '../runner/protocol';
	import { isCodeFragment, readFragment, writeFragment } from '../share';
	import CopyButton from './CopyButton.svelte';
	import RunFiles from './RunFiles.svelte';
	import VersionNote from './VersionNote.svelte';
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
	const showsExpected = $derived(runner.status === 'idle');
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
	 * Create a link to the package page that also opens the edited code.
	 *
	 * @returns The address, or `undefined` if the code is too long for one.
	 */
	function createLink(): string | undefined {
		const fragment = edited ? writeFragment(code) : '';
		const { href } = new URL(resolve('/packages/[id]', { id }), location.href);
		return fragment === undefined ? undefined : href + fragment;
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
	<div class="bar">
		{#if runtime.kind === 'browser'}
			<a
				class="marimo"
				rel="external noreferrer"
				href={createMarimoUrl(code, runtime.requirements)}
			>
				<span>
					Open in marimo.app
					<ExternalIcon aria-hidden="true" />
				</span>
				<span class="visually-hidden">, another site, which runs this code</span>
			</a>
			<CopyButton
				label="Share"
				text={createLink}
				done={edited ? 'Link to your code copied' : 'Link copied'}
				problem="This code is too long for a link."
			>
				{#snippet icon()}<ShareIcon aria-hidden="true" />{/snippet}
			</CopyButton>
		{/if}
		<CopyButton label="Copy code" text={() => code} />
	</div>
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

	{#if runtime.kind === 'browser'}
		<div class="controls">
			<button
				type="button"
				class={['key run', draft !== undefined && 'editing', !runner.busy && 'key--primary']}
				onclick={() => {
					if (runner.busy) runner.stop();
					else run();
				}}
			>
				{runner.busy ? 'Stop' : 'Run'}
				{#if draft !== undefined && !runner.busy}
					<!-- The shortcut only works in the editor, which describes it to screen readers. -->
					<kbd aria-hidden="true">
						{#if isMac()}<CommandIcon />{:else}Ctrl{/if}<EnterIcon />
					</kbd>
				{/if}
			</button>
			{#if draft === undefined}
				<button type="button" class="key" onclick={edit}>Edit</button>
			{:else}
				<button type="button" class="key" onclick={reset}>Reset</button>
			{/if}
			<p role="status">{message}</p>
			{#if version}
				<div class="version">
					<VersionNote {name} {version} used={runner.versions?.packages[version.requirement]} />
				</div>
			{/if}
		</div>
	{/if}

	<div class="output">
		<p>
			{#if runtime.kind === 'recorded'}Recorded output. {runtime.reason}{:else if runtime.kind === 'example'}Not
				run. {runtime.reason}{:else if !showsExpected}Output{:else if edited}Expected output of the
				original code{:else}Expected output{/if}
		</p>
		{#if !isExample && !(runner.error && !output)}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<pre class="slim-scroll" tabindex="0" aria-label="Output">{output}</pre>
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
		/* The panel is dark in both modes, and its output is lighter than its code. */
		--color-scroll: color-mix(in oklab, var(--color-graphite-muted) 80%, transparent);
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
		padding: var(--space-xs) var(--space-lg) var(--space-lg);
		overflow-x: auto;
		scrollbar-width: thin;
		scrollbar-color: var(--color-scroll) transparent;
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
	.controls p:empty {
		flex: none;
	}
	.version {
		flex-basis: 100%;
	}
	.run {
		gap: var(--space-xs);
		min-width: 5.5rem;
	}
	/* Wide enough for the shortcut, so that nothing moves when Run becomes Stop. */
	.editing {
		min-width: 9rem;
	}
	kbd {
		display: inline-flex;
		align-items: center;
		gap: var(--space-3xs);
		padding: var(--space-2xs);
		border: var(--rule-hair) solid color-mix(in oklab, currentColor 45%, transparent);
		border-radius: var(--radius-input);
		font: 400 var(--text-xs) / 1 var(--font-outlier);
	}
	.bar {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		padding: var(--space-2xs) var(--space-sm) 0 var(--space-lg);
		color: var(--color-graphite-ink);
	}
	.marimo {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-right: auto;
		border-radius: var(--radius-input);
		color: var(--color-marimo);
		font: 500 var(--text-sm) / 1 var(--font-display);
		text-decoration: none;
		white-space: nowrap;
	}
	.marimo > span:first-child {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		padding: var(--space-xs) var(--space-sm);
		border: var(--rule-hair) solid color-mix(in oklab, currentColor 45%, transparent);
		border-radius: var(--radius-input);
	}
	.marimo:hover {
		color: var(--color-marimo-hover);
	}
	.marimo:hover > span:first-child {
		border-color: currentColor;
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
	}
	.output .error {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	@media (hover: none) {
		.editing {
			min-width: 5.5rem;
		}
		kbd {
			display: none;
		}
	}
</style>
