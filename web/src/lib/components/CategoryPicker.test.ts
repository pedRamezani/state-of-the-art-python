import { createEvent, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveCategories } from '../catalog';
import { testCatalog } from '../testing';
import CategoryPicker from './CategoryPicker.svelte';

const categories = resolveCategories(testCatalog);
const [first] = categories;
if (!first) throw new Error('The test catalog has no categories.');
const hidePopover = vi.fn();
const onselect = vi.fn();

/**
 * Show the picker with one match in the first category.
 *
 * @param selected The chosen category.
 */
function show(selected = ''): void {
	render(CategoryPicker, { categories, counts: { [first?.id ?? '']: 1 }, selected, onselect });
}

/**
 * Find a category link. jsdom treats the list as a closed popover, so it counts as hidden.
 *
 * @param name What a screen reader reads.
 * @returns The link.
 */
function getLink(name: string): HTMLElement {
	return screen.getByRole('link', { name, hidden: true });
}

beforeEach(() => {
	vi.clearAllMocks();
	// jsdom has neither media queries nor popovers.
	vi.stubGlobal('matchMedia', () => ({
		matches: false,
		addEventListener: vi.fn(),
		removeEventListener: vi.fn()
	}));
	HTMLElement.prototype.hidePopover = hidePopover;
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('CategoryPicker', () => {
	it('names the choice and reads the counts aloud', () => {
		show(first.id);
		expect(screen.getByRole('button')).toHaveAccessibleName(`Category: ${first.title}`);
		const link = getLink(`${first.title} 1 job`);
		expect(link).toHaveAttribute('aria-current', 'true');
		expect(getLink('All categories 1 job')).not.toHaveAttribute('aria-current');
		expect(screen.getAllByRole('link', { name: /0 jobs$/, hidden: true })).toHaveLength(
			categories.length - 1
		);
	});

	it('chooses in place and closes the list', async () => {
		show();
		const link = getLink(`${first.title} 1 job`);
		const click = createEvent.click(link);
		await fireEvent(link, click);
		expect(click.defaultPrevented).toBe(true);
		expect(onselect).toHaveBeenCalledExactlyOnceWith(first.id);
		expect(hidePopover).toHaveBeenCalledOnce();
	});

	it('leaves a click for a new tab to the browser', async () => {
		show();
		const link = getLink(`${first.title} 1 job`);
		expect(link).toHaveAttribute('href', `/categories/${first.id}`);
		const click = createEvent.click(link, { ctrlKey: true });
		await fireEvent(link, click);
		expect(click.defaultPrevented).toBe(false);
		expect(onselect).not.toHaveBeenCalled();
	});
});
