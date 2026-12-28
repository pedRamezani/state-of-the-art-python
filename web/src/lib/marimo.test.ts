import lzString from 'lz-string';
import { expect, it } from 'vitest';
import { createMarimoUrl } from './marimo';

it('puts the code in one cell and lists what it needs', () => {
	const url = createMarimoUrl('text = """\n  a\n\nb"""\nprint(text)\n', ['ibis-framework[duckdb]']);
	const [address, notebook] = url.split('#code/');
	expect(address).toBe('https://marimo.app/');
	const source = lzString.decompressFromEncodedURIComponent(notebook ?? '');
	expect(source).toContain(
		'# dependencies = [\n#     "marimo",\n#     "ibis-framework[duckdb]",\n# ]'
	);
	expect(source).toContain(
		'async def _():\n    text = """\n      a\n\n    b"""\n    print(text)\n    return\n'
	);
});
