import { syntaxTree } from '@codemirror/language';
import {
	Decoration,
	ViewPlugin,
	type DecorationSet,
	type EditorView,
	type ViewUpdate
} from '@codemirror/view';

const mark = Decoration.mark({ class: 'cm-docstring' });

/**
 * Find strings that stand on their own, which is how Python documents code.
 *
 * @param view The editor.
 * @returns Marks for every such string.
 */
function findDocstrings(view: EditorView): DecorationSet {
	const ranges: { from: number; to: number }[] = [];
	syntaxTree(view.state).iterate({
		enter: ({ name, from, to, node }) => {
			if (name === 'String' && node.parent?.name === 'ExpressionStatement') {
				ranges.push({ from, to });
			}
		}
	});
	return Decoration.set(ranges.map(({ from, to }) => mark.range(from, to)));
}

/** Editor extension that lets docstrings be styled like comments, as on the rest of the site. */
export const docstrings = ViewPlugin.define(
	(view) => ({
		decorations: findDocstrings(view),
		update(update: ViewUpdate) {
			if (update.docChanged || syntaxTree(update.startState) !== syntaxTree(update.state)) {
				this.decorations = findDocstrings(update.view);
			}
		}
	}),
	{ decorations: (plugin) => plugin.decorations }
);
