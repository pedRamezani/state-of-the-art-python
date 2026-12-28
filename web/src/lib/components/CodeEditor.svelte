<!--
@component
A Python editor that looks like the highlighted snippet it replaces.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
	import { python } from '@codemirror/lang-python';
	import {
		HighlightStyle,
		indentOnInput,
		indentUnit,
		syntaxHighlighting
	} from '@codemirror/language';
	import { EditorState } from '@codemirror/state';
	import { drawSelection, EditorView, keymap } from '@codemirror/view';
	import { tags } from '@lezer/highlight';
	import { docstrings } from '../docstrings';
	import { isApple } from '../keyboard';

	/** Component properties. */
	interface Props {
		/** The code. */
		value: string;
		/** Accessible name. */
		label: string;
		/** Whether to move the focus into the editor at once. */
		focus: boolean;
		/** Called for Ctrl+Enter or Cmd+Enter. */
		onrun: () => void;
	}

	let { value = $bindable(), label, focus, onrun }: Props = $props();
	let element: HTMLDivElement;

	const highlighting = HighlightStyle.define([
		{
			tag: [tags.keyword, tags.string, tags.number, tags.bool, tags.null, tags.operator],
			color: 'var(--color-accent-2)'
		},
		{ tag: [tags.comment, tags.punctuation], color: 'var(--color-graphite-muted)' }
	]);

	onMount(() => {
		const view = new EditorView({
			parent: element,
			state: EditorState.create({
				doc: value,
				extensions: [
					python(),
					indentUnit.of('    '),
					indentOnInput(),
					history(),
					drawSelection(),
					syntaxHighlighting(highlighting),
					docstrings,
					EditorView.contentAttributes.of({
						'aria-label': label,
						'aria-description': `${isApple() ? 'Command' : 'Control'}+Enter runs the code. Tab indents. Press Escape, then Tab, to leave the editor.`
					}),
					EditorView.updateListener.of((update) => {
						if (update.docChanged) value = update.state.doc.toString();
					}),
					keymap.of([
						{
							key: 'Mod-Enter',
							run: () => {
								onrun();
								return true;
							}
						},
						...defaultKeymap,
						...historyKeymap,
						indentWithTab
					])
				]
			})
		});
		if (focus) view.focus();
		return () => {
			view.destroy();
		};
	});
</script>

<div class="editor" bind:this={element}></div>

<style>
	.editor :global(.cm-editor) {
		outline: none;
	}
	.editor:focus-within {
		outline: 2px solid var(--color-accent-2);
		outline-offset: -2px;
	}
	.editor :global(.cm-scroller) {
		padding: var(--space-xs) var(--space-lg) var(--space-lg);
		overflow-x: auto;
		scrollbar-width: thin;
		scrollbar-color: var(--color-scroll) transparent;
		font: 400 var(--text-sm) / 1.65 var(--font-outlier);
	}
	.editor :global(.cm-content) {
		padding: 0;
		caret-color: var(--color-accent-2);
	}
	.editor :global(.cm-content:focus-visible) {
		outline: none;
	}
	.editor :global(.cm-line) {
		padding: 0;
	}
	.editor :global(.cm-cursor) {
		border-left-color: var(--color-accent-2);
	}
	.editor :global(.cm-editor .cm-scroller .cm-selectionLayer .cm-selectionBackground) {
		background: color-mix(in oklab, var(--color-accent-2) 30%, transparent);
	}
	.editor :global(.cm-docstring),
	.editor :global(.cm-docstring *) {
		color: var(--color-graphite-muted);
	}
</style>
