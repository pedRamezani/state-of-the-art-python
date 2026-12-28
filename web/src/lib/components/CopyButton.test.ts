import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import CopyButton from './CopyButton.svelte';

const writeText = vi.fn();

beforeEach(() => {
	vi.useFakeTimers();
	writeText.mockReset().mockResolvedValue(undefined);
	vi.stubGlobal('navigator', { clipboard: { writeText } });
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

it('confirms a copy for a moment', async () => {
	render(CopyButton, { label: 'Copy code', text: () => 'print(1)' });
	const button = screen.getByRole('button', { name: 'Copy code' });
	const icon = button.innerHTML;
	await fireEvent.click(button);
	await vi.advanceTimersByTimeAsync(0);
	expect(writeText).toHaveBeenCalledWith('print(1)');
	expect(screen.getByRole('status')).toHaveTextContent('Copied');
	expect(button.innerHTML).not.toBe(icon);
	await vi.advanceTimersByTimeAsync(3_000);
	expect(screen.getByRole('status').textContent).toBe('');
	expect(button.innerHTML).toBe(icon);
});

it('says so when copying is blocked or there is nothing to copy', async () => {
	writeText.mockRejectedValue(new Error());
	const { rerender } = render(CopyButton, { label: 'Copy', text: () => 'a' });
	await fireEvent.click(screen.getByRole('button'));
	await vi.advanceTimersByTimeAsync(0);
	expect(screen.getByRole('status')).toHaveTextContent('Copying is blocked by the browser.');
	await rerender({ text: () => undefined, problem: 'Too long.' });
	await fireEvent.click(screen.getByRole('button'));
	expect(screen.getByRole('status')).toHaveTextContent('Too long.');
});
