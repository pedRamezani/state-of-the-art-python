import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/svelte';
import { afterEach } from 'vitest';

// jsdom has no temporary file addresses.
let files = 0;
URL.createObjectURL = () => `blob:test/${++files}`;
URL.revokeObjectURL = () => undefined;

afterEach(() => {
	cleanup();
});

// jsdom has no layout, so it cannot scroll to an element.
Element.prototype.scrollIntoView = () => undefined;
