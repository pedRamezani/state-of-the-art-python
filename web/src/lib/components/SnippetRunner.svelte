<!--
@component
A snippet that can be edited and run in the browser, shown with its recorded output, or shown as an example.
-->
<script lang="ts">
	import { onDestroy, onMount, type Snippet } from 'svelte';
	import ErrorIcon from '~icons/lucide/circle-x';
	import CommandIcon from '~icons/lucide/command';
	import EnterIcon from '~icons/lucide/corner-down-left';
	import ExternalIcon from '~icons/lucide/external-link';
	import ShareIcon from '~icons/lucide/share-2';
	import { resolve } from '$app/paths';
	import type { Snippet as CodeSnippet } from '../data/types';
	import marimoIcon from '../assets/marimo.png?no-inline';
	import { isApple, isRunShortcut } from '../keyboard';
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
		snippet: CodeSnippet;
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

	const uid = $props.id();
	const runner = new PythonRunner(() => createWorker());
	let draft = $state<string>();
	/** Whether the draft came from the address, in which case the page must not take the focus. */
	let linked = $state(false);
	/** Counts the links opened, because the editor only reads its text when it is created. */
	let opened = $state(0);
	/** What the reader should know about a link they opened. */
	let notice = $state('');
	/** The edited code that Reset removed, until it is brought back. */
	let discarded = $state<string>();
	/** Whether the code was changed since the editor opened, even if it was changed back. */
	let changed = false;
	let runButton = $state<HTMLButtonElement>();
	let failure = $state<HTMLElement>();
	const code = $derived(draft ?? snippet.code);
	const edited = $derived(code !== snippet.code);
	const canUndo = $derived(discarded !== undefined && !edited);
	const runtime = $derived(snippet.runtime);

	const messages: Record<Exclude<RunStatus, 'idle' | 'done'>, string> = {
		loading: 'Loading Python. The first run takes a few seconds.',
		installing: 'Installing packages.',
		running: 'Running.',
		error: 'The code stopped with an error.',
		stopped: 'Stopped.'
	};

	const showsExpected = $derived(runner.status === 'idle');
	const heading = $derived.by(() => {
		if (runtime.kind === 'recorded') return `Recorded output. ${runtime.reason}`;
		if (runtime.kind === 'example') return `Not run. ${runtime.reason}`;
		if (runner.status === 'idle') {
			return `Expected output${edited ? ' of the original code' : ''}`;
		}
		if (runner.status !== 'done') return messages[runner.status];
		const used = Object.entries(runner.versions?.packages ?? {}).map((item) => item.join(' '));
		const python = `Python ${runner.versions?.python ?? ''}`;
		return `Ran in your browser with ${[...used, python].join(', ')}.`;
	});
	const isExample = $derived(runtime.kind === 'example');
	const output = $derived(showsExpected ? snippet.output : runner.output);

	/** Run the code as currently edited. */
	function run(): void {
		if (runtime.kind !== 'browser') return;
		runner.run({ code, requirements: [...runtime.requirements] });
	}

	/** Open the editor. */
	function edit(): void {
		linked = false;
		changed = false;
		draft = snippet.code;
	}

	/**
	 * Show the original snippet again and forget earlier runs. The edited code can be brought back.
	 *
	 * @param event The click. The second one of a double-click on Edit does nothing.
	 */
	function reset(event: MouseEvent): void {
		if (event.detail > 1) return;
		if (edited) discarded = draft;
		draft = undefined;
		// Without a change, an earlier run is still a run of this code.
		if (!changed) return;
		notice = '';
		runner.reset();
		updateAddress();
	}

	/** Open the editor with the code that Reset removed. */
	function undoReset(): void {
		linked = false;
		opened += 1;
		draft = discarded;
		discarded = undefined;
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
		changed = true;
		opened += 1;
		draft = shared ?? undefined;
		notice =
			shared === null
				? 'The code in this link is damaged or too long. This is the original.'
				: 'This code came with the link. Check it before you run it.';
	}

	/**
	 * Tell whether the reader is still looking at the Run button.
	 *
	 * @returns Whether any part of it is in view.
	 */
	function showsRunButton(): boolean {
		if (!runButton) return false;
		const { top, bottom } = runButton.getBoundingClientRect();
		return bottom >= 0 && top <= innerHeight;
	}

	/**
	 * Run the code with the shortcut that the Run button shows, as long as the button is in view.
	 *
	 * @param event The key press. The editor handles its own.
	 */
	function onkeydown(event: KeyboardEvent): void {
		if (!isRunShortcut(event) || !showsRunButton()) return;
		event.preventDefault();
		run();
	}

	onMount(openLink);

	$effect(() => {
		if (draft === undefined) return;
		if (edited) changed = true;
		// Browsers limit how often a page may change its address.
		const timer = setTimeout(updateAddress, 400);
		return () => {
			clearTimeout(timer);
		};
	});

	// The message can be below the fold. A reader who moved on stays where they are.
	$effect(() => {
		if (failure && showsRunButton()) failure.scrollIntoView({ block: 'nearest' });
	});

	onDestroy(() => {
		runner.dispose();
	});
</script>

<svelte:window onhashchange={openLink} {onkeydown} />

{#snippet preview()}
	{#if edited}
		<div class="code"><pre>{code}</pre></div>
	{:else}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by Shiki at build time -->
		<div class="code">{@html html}</div>
	{/if}
{/snippet}

{#snippet runFace()}
	Run
	<!-- Both are in the page, because it is built without knowing the reader's system. -->
	<kbd aria-hidden="true">
		<span class="apple"><CommandIcon /></span><span class="other">Ctrl</span><EnterIcon />
	</kbd>
{/snippet}

{#snippet editFace()}Edit{/snippet}

<!-- Both labels take up space, so that the button keeps its size when the other one shows. -->
{#snippet faces(first: Snippet, second: string, showSecond: boolean)}
	<span class="faces">
		<span class={{ off: showSecond }} aria-hidden={showSecond}>{@render first()}</span>
		<span class={{ off: !showSecond }} aria-hidden={!showSecond}>{second}</span>
	</span>
{/snippet}

<section class="panel cut" aria-label="{name} snippet">
	<div class="bar">
		{#if draft !== undefined}
			<p class="hint" id="{uid}-keys">
				Press Esc, then Tab to leave the editor<span class="visually-hidden">
					. Tab indents. {isApple() ? 'Command' : 'Control'}+Enter runs the code.
				</span>
			</p>
		{/if}
		{#if runtime.kind === 'browser'}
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
					describedby="{uid}-keys"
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
				class={['key', !runner.busy && 'key--primary']}
				bind:this={runButton}
				onclick={() => {
					if (runner.busy) runner.stop();
					else run();
				}}
			>
				{@render faces(runFace, 'Stop', runner.busy)}
			</button>
			<button
				type="button"
				class="key"
				onclick={(event) => {
					if (draft === undefined) edit();
					else reset(event);
				}}
			>
				{@render faces(editFace, 'Reset', draft !== undefined)}
			</button>
			<a
				class="marimo"
				rel="external noreferrer"
				href={createMarimoUrl(code, runtime.requirements)}
				title="Opens marimo.app"
			>
				<img src={marimoIcon} alt="" width="20" height="20" />
				Open in marimo
				<ExternalIcon aria-hidden="true" />
				<span class="visually-hidden">, on marimo.app, another site, which runs this code</span>
			</a>
			{#if version}
				<div class="version">
					<VersionNote {name} {version} used={runner.versions?.packages[version.requirement]} />
				</div>
			{/if}
		</div>
	{/if}

	<div class="output">
		{#if runtime.kind === 'browser'}
			<div class={['undo', canUndo && 'filled']}>
				<!-- Always in the page, because screen readers only announce changes to it. -->
				<p role="status">{canUndo ? 'Your changes were removed.' : ''}</p>
				{#if canUndo}
					<button type="button" class="key" onclick={undoReset}>Undo reset</button>
				{/if}
			</div>
		{/if}
		<p role={runtime.kind === 'browser' ? 'status' : undefined}>
			{#if notice && showsExpected}<span class="notice">{notice}</span>{/if}
			{#if runner.status === 'error'}
				<span class="failure" bind:this={failure}>
					<strong><ErrorIcon aria-hidden="true" />{heading}</strong>
					{#if runner.summary}<span class="summary">{runner.summary}</span>{/if}
				</span>
			{:else}
				{heading}
			{/if}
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
		container-type: inline-size;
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
	.panel :is(.key, .marimo):focus-visible {
		outline-offset: 2px;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-lg) var(--space-sm);
		padding: 0 var(--space-lg) var(--space-md);
	}
	.version {
		flex-basis: 100%;
	}
	.faces {
		display: grid;
		justify-items: center;
	}
	.faces > span {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		grid-area: 1 / 1;
	}
	.off {
		visibility: hidden;
	}
	.controls .key {
		position: relative;
	}
	/* Quieter than Run in both modes. */
	.panel .key:not(:global(.key--primary)) {
		border-color: var(--color-graphite-key-rule);
		background: var(--color-graphite-key);
		color: var(--color-graphite-ink);
	}
	.panel .key:not(:global(.key--primary), :active) {
		box-shadow: var(--shadow-key-graphite);
	}
	/* A small keycap on the bottom edge of the button, so that the label stands alone. */
	kbd {
		position: absolute;
		bottom: 0;
		left: 50%;
		transform: translate(-50%, 75%);
		display: inline-flex;
		align-items: center;
		gap: var(--space-3xs);
		padding: var(--space-3xs) var(--space-xs);
		border: var(--rule-hair) solid var(--color-graphite-muted);
		background: var(--color-graphite-2);
		color: var(--color-graphite-ink);
		border-radius: var(--radius-input);
		font: 400 var(--text-xs) / 1 var(--font-outlier);
	}
	kbd span {
		display: inline-flex;
	}
	.apple,
	:global([data-apple]) .other {
		display: none;
	}
	:global([data-apple]) .apple {
		display: inline-flex;
	}
	.bar {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		padding: var(--space-2xs) var(--space-sm) 0 var(--space-lg);
		color: var(--color-graphite-ink);
	}
	.hint {
		flex: 1;
		min-width: 0;
		font-size: var(--text-xs);
		line-height: 1.2;
		color: var(--color-graphite-muted);
		/* Keeps its place, so that nothing moves when the focus changes. */
		visibility: hidden;
	}
	.panel:has(:global(.cm-content:focus)) .hint {
		visibility: visible;
	}
	.undo {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-xs) var(--space-md);
		font-size: var(--text-sm);
	}
	.undo.filled {
		margin-bottom: var(--space-md);
	}
	.marimo {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		min-height: 44px;
		margin-left: auto;
		border-radius: var(--radius-input);
		color: var(--color-graphite-ink);
		font-size: var(--text-sm);
		text-decoration: none;
	}
	.marimo:hover {
		text-decoration: underline;
	}
	.marimo :global(svg) {
		color: var(--color-graphite-muted);
	}
	/* The link gets its own line here, below Run. */
	@container (max-width: 31rem) {
		.marimo {
			margin-left: 0;
		}
	}
	.output {
		padding: var(--space-md) var(--space-lg) var(--space-lg);
		background: var(--color-graphite-2);
	}
	.output > p {
		font-size: var(--text-sm);
		color: var(--color-graphite-muted);
	}
	.notice {
		display: block;
		margin-bottom: var(--space-xs);
		color: var(--color-graphite-ink);
	}
	.failure {
		display: block;
		scroll-margin-bottom: var(--space-lg);
	}
	.failure strong {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		color: var(--color-graphite-error);
		font-weight: 600;
	}
	.failure :global(svg) {
		flex: none;
	}
	.summary {
		display: block;
		margin-top: var(--space-xs);
		color: var(--color-graphite-ink);
		font-family: var(--font-outlier);
		overflow-wrap: anywhere;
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
		kbd {
			display: none;
		}
	}
</style>
