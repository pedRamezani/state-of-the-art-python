import { afterEach, expect, it } from 'vitest';
import { isRunShortcut, isSearchShortcut } from './keyboard';

afterEach(() => {
	delete document.documentElement.dataset.apple;
	document.body.replaceChildren();
});

/**
 * Press Enter on an element.
 *
 * @param tag Name of the element.
 * @param options Modifier keys.
 * @returns Whether the key press asks to run the code.
 */
function press(tag: string, options: KeyboardEventInit): boolean {
	const element = document.body.appendChild(document.createElement(tag));
	let result = false;
	element.addEventListener('keydown', (event) => {
		result = isRunShortcut(event);
	});
	element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ...options }));
	return result;
}

it('uses the key of the system', () => {
	expect(press('div', { ctrlKey: true })).toBe(true);
	expect(press('div', { metaKey: true })).toBe(false);
	document.documentElement.dataset.apple = '';
	expect(press('div', { ctrlKey: true })).toBe(false);
	expect(press('div', { metaKey: true })).toBe(true);
});

it('ignores other keys and held keys', () => {
	expect(press('div', {})).toBe(false);
	expect(press('div', { ctrlKey: true, key: 'a' })).toBe(false);
	expect(press('div', { ctrlKey: true, shiftKey: true })).toBe(false);
	expect(press('div', { ctrlKey: true, repeat: true })).toBe(false);
});

it('leaves links and form fields alone, but not buttons', () => {
	for (const tag of ['a', 'input', 'select', 'textarea']) {
		expect(press(tag, { ctrlKey: true })).toBe(false);
	}
	expect(press('button', { ctrlKey: true })).toBe(true);
});

it('searches with a slash, but not while the reader types or uses another shortcut', () => {
	const slash = (tag: string, options: KeyboardEventInit = {}): boolean => {
		const element = document.body.appendChild(document.createElement(tag));
		let result = false;
		element.addEventListener('keydown', (event) => {
			result = isSearchShortcut(event);
		});
		element.dispatchEvent(new KeyboardEvent('keydown', { key: '/', ...options }));
		return result;
	};
	expect(slash('a')).toBe(true);
	expect(slash('div', { shiftKey: true })).toBe(true);
	expect(slash('div', { ctrlKey: true })).toBe(false);
	expect(slash('div', { key: 'a' })).toBe(false);
	expect(slash('input')).toBe(false);
});
