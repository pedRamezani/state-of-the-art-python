/**
 * Check whether shortcuts use the Command key. A script in `app.html` finds out before the first
 * paint, with the test the code editor uses.
 *
 * @returns True on Apple devices.
 */
export function isApple(): boolean {
	return document.documentElement.dataset.apple !== undefined;
}

/**
 * Check whether a key press asks for the search.
 *
 * @param event The key press.
 * @returns True for a slash, unless the reader is typing it somewhere. Some keyboards need Shift for it.
 */
export function isSearchShortcut(event: KeyboardEvent): boolean {
	const { key, metaKey, ctrlKey, altKey, repeat, defaultPrevented, target } = event;
	if (key !== '/' || metaKey || ctrlKey || altKey || repeat || defaultPrevented) return false;
	return !(
		target instanceof Element && target.closest('input, select, textarea, [contenteditable]')
	);
}

/**
 * Check whether a key press asks to run the code, outside the editor.
 *
 * @param event The key press.
 * @returns True for Command+Enter or Ctrl+Enter, unless something else on the page uses it.
 */
export function isRunShortcut(event: KeyboardEvent): boolean {
	const { key, metaKey, ctrlKey, shiftKey, altKey, repeat, defaultPrevented, target } = event;
	const wanted = isApple() ? metaKey && !ctrlKey : ctrlKey && !metaKey;
	if (key !== 'Enter' || !wanted || shiftKey || altKey || repeat || defaultPrevented) return false;
	// Links open in a new tab with this shortcut, and form fields belong to the reader's typing.
	return !(
		target instanceof Element && target.closest('a, input, select, textarea, [contenteditable]')
	);
}
