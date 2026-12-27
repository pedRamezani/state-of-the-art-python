import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import ModeToggle from './ModeToggle.svelte';

let system: EventTarget & { matches: boolean };

beforeEach(() => {
	system = Object.assign(new EventTarget(), { matches: false });
	vi.stubGlobal('matchMedia', () => system);
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
	localStorage.clear();
	delete document.documentElement.dataset.mode;
});

it('remembers a choice, and forgets it when it matches the system', async () => {
	render(ModeToggle);
	const button = screen.getByRole('button', { name: 'Dark mode', pressed: false });
	await fireEvent.click(button);
	expect(button).toHaveAttribute('aria-pressed', 'true');
	expect(document.documentElement.dataset.mode).toBe('dark');
	expect(localStorage.getItem('mode')).toBe('dark');
	await fireEvent.click(button);
	expect(document.documentElement.dataset.mode).toBeUndefined();
	expect(localStorage.getItem('mode')).toBeNull();
});

it('follows the system without a choice', async () => {
	render(ModeToggle);
	system.matches = true;
	system.dispatchEvent(new Event('change'));
	expect(await screen.findByRole('button', { pressed: true })).toBeVisible();
});

it('still switches when storage is blocked', async () => {
	vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
		throw new Error('blocked');
	});
	render(ModeToggle);
	await fireEvent.click(screen.getByRole('button'));
	expect(document.documentElement.dataset.mode).toBe('dark');
});
