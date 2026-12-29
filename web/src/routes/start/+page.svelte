<script lang="ts">
	import type { PageProps } from './$types';
	import { resolve } from '$app/paths';
	import Command from '#lib/components/Command.svelte';
	import InstallCommand from '#lib/components/InstallCommand.svelte';
	import { SITE_NAME } from '#lib/site.ts';

	let { data }: PageProps = $props();

	const CREATE = 'uv init --no-package my-first-project\ncd my-first-project';
	const PROGRAM = `from rich import print

print("[bold green]Hello![/bold green] My first package works.")`;
</script>

<svelte:head>
	<title>New to Python? Start here | {SITE_NAME}</title>
	<meta
		name="description"
		content="Install uv, create a Python project, run your first program and add a package to it."
	/>
</svelte:head>

<div class="container page">
	<a href="{resolve('/')}#jobs">All packages</a>
	<h1>New to Python? Start here</h1>
	<p class="lead">Four steps to a first program that runs on your computer.</p>

	<ol>
		<li>
			<div class="text">
				<h2>Install uv</h2>
				<p>
					<a href={resolve('/packages/[id]', { id: 'uv' })}>uv</a> installs Python and packages for you.
					Open a terminal, which is called Terminal on macOS and Linux and PowerShell on Windows. Paste
					the command for your system and press Enter.
				</p>
				<p>Then close the terminal and open a new one, so that it finds uv.</p>
			</div>
			<InstallCommand commands={data.installers} />
		</li>
		<li>
			<div class="text">
				<h2>Create a project</h2>
				<p>
					A project is a folder for one program and the packages it uses. These commands create it,
					with a small program called <code>main.py</code>, and move the terminal into it.
				</p>
			</div>
			<Command name="commands to create a project" text={CREATE} />
		</li>
		<li>
			<div class="text">
				<h2>Run it</h2>
				<p>
					If your computer has no suitable Python, uv downloads it now. The program answers with
					<samp>Hello from my-first-project!</samp>
				</p>
			</div>
			<Command name="command to run the program" text="uv run main.py" />
		</li>
		<li>
			<div class="text">
				<h2>Add a package</h2>
				<p>
					A package is code that others wrote for you to use.
					<a href={resolve('/packages/[id]', { id: 'rich' })}>Rich</a> adds colour to a terminal.
				</p>
				<p>
					Add it, open <code>main.py</code> in a text editor, and replace everything in it with the code
					shown here. Save the file and run it again: the first word is now green.
				</p>
			</div>
			<div class="commands">
				<Command name="command to add Rich" text="uv add rich" />
				<Command name="code for main.py" text={PROGRAM} />
				<Command name="command to run the program again" text="uv run main.py" />
			</div>
		</li>
	</ol>

	<section class="next" aria-labelledby="next-title">
		<h2 id="next-title">Where to go next</h2>
		<ul>
			<li>
				Learn the language with the
				<a rel="external" href="https://docs.python.org/3/tutorial/">official Python tutorial</a>.
			</li>
			<li>
				Try a package without installing it: open
				<a href={resolve('/packages/[id]', { id: 'polars' })}>Polars</a> and press Run.
			</li>
			<li>
				See which packages a <a href={resolve('/stacks')}>
					web API, a data analysis or a command-line tool
				</a>
				needs.
			</li>
			<li>Look up the package for <a href="{resolve('/')}#jobs">one job</a>.</li>
		</ul>
	</section>
</div>

<style>
	h1 {
		margin-block: var(--space-lg) var(--space-md);
	}
	h2 {
		font-size: var(--text-2xl);
	}
	ol {
		margin: var(--space-2xl) 0 0;
		padding: 0;
		list-style: none;
		counter-reset: step;
	}
	ol > li {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		align-items: start;
		gap: var(--space-lg) var(--gap-columns);
		padding-block: var(--space-xl);
		border-top: var(--rule-hair) solid var(--color-rule);
		counter-increment: step;
	}
	ol h2::before {
		content: counter(step) '. ';
	}
	.text,
	.commands {
		display: grid;
		gap: var(--space-md);
		min-width: 0;
	}
	.text p,
	ul {
		color: var(--color-ink-2);
	}
	code,
	samp {
		font: 400 0.9em / 1 var(--font-outlier);
		overflow-wrap: anywhere;
	}
	.next {
		padding-top: var(--space-xl);
		border-top: var(--rule-hair) solid var(--color-rule);
	}
	ul {
		display: grid;
		gap: var(--space-sm);
		margin: var(--space-md) 0 0;
		padding-left: var(--space-lg);
	}
	@media (max-width: 60rem) {
		ol > li {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
