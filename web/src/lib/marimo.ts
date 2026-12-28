import lzString from 'lz-string';

/**
 * Write code as a marimo notebook with one cell.
 *
 * @param code The code.
 * @param requirements Packages the code needs.
 * @returns The notebook file.
 */
export function createNotebook(code: string, requirements: readonly string[]): string {
	const dependencies = ['marimo', ...requirements.filter((item) => item !== 'marimo')];
	// marimo removes the indentation again, also inside strings and from code with syntax errors.
	const cell = code.trimEnd().replace(/^(?=.*\S)/gm, '    ');
	return `# /// script
# dependencies = [
${dependencies.map((item) => `#     ${JSON.stringify(item)},`).join('\n')}
# ]
# ///

import marimo

app = marimo.App()


@app.cell
async def _():
${cell}
    return


if __name__ == "__main__":
    app.run()
`;
}

/**
 * Create a link that opens code in marimo's playground, which runs it in the browser.
 *
 * The format is documented at https://docs.marimo.io/guides/publishing/playground/.
 *
 * @param code The code.
 * @param requirements Packages the code needs.
 * @returns The address, with the notebook in its fragment.
 */
export function createMarimoUrl(code: string, requirements: readonly string[]): string {
	const notebook = lzString.compressToEncodedURIComponent(createNotebook(code, requirements));
	return `https://marimo.app/#code/${notebook}`;
}
