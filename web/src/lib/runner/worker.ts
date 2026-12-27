/// <reference lib="webworker" />
import { loadPyodide, version, type PyodideAPI } from 'pyodide';
import type { RunEvent, RunRequest, RunVersions } from './protocol';

declare const self: DedicatedWorkerGlobalScope;

let runtime: Promise<PyodideAPI> | undefined;

/**
 * Send an event to the page.
 *
 * @param event The event.
 */
function send(event: RunEvent): void {
	self.postMessage(event);
}

/**
 * Load Pyodide once per worker. The runtime comes from jsDelivr, pinned to the installed version.
 *
 * @returns The running Python interpreter.
 */
function getRuntime(): Promise<PyodideAPI> {
	runtime ??= loadPyodide({ indexURL: `https://cdn.jsdelivr.net/pyodide/v${version}/full/` });
	return runtime;
}

/**
 * Install the requirements, run the code and report the versions used.
 *
 * @param request What to run.
 */
async function run({ code, requirements }: RunRequest): Promise<void> {
	send({ type: 'stage', stage: 'loading' });
	const pyodide = await getRuntime();
	// The installer prints its own progress, which does not belong in the snippet's output.
	const ignore = (): void => undefined;
	pyodide.setStdout({ batched: ignore });
	pyodide.setStderr({ batched: ignore });

	send({ type: 'stage', stage: 'installing' });
	await pyodide.loadPackage('micropip', { messageCallback: () => undefined });
	const locals = pyodide.toPy({ requirements }) as unknown;
	const versions = (await pyodide.runPythonAsync(
		`
import json, platform
from importlib.metadata import version
import micropip
await micropip.install(requirements)
json.dumps({"python": platform.python_version(), "packages": {name: version(name) for name in (item.split("[")[0] for item in requirements)}})
`,
		{ globals: locals as never }
	)) as string;

	// Raw writes keep text exactly as printed, including output that does not end in a newline.
	const print = (): { write: (buffer: Uint8Array) => number } => {
		const decoder = new TextDecoder();
		return {
			write: (buffer) => {
				send({ type: 'output', text: decoder.decode(buffer, { stream: true }) });
				return buffer.length;
			}
		};
	};
	pyodide.setStdout(print());
	pyodide.setStderr(print());
	send({ type: 'stage', stage: 'running' });
	await pyodide.runPythonAsync(code, {
		globals: pyodide.toPy({ __name__: '__main__' }) as never,
		// A real file name lets packages such as marimo look up the source of a function.
		filename: 'snippet.py'
	});
	send({ type: 'done', versions: JSON.parse(versions) as RunVersions });
}

self.addEventListener('message', (event: MessageEvent<RunRequest>) => {
	run(event.data).catch((error: unknown) => {
		send({ type: 'error', message: error instanceof Error ? error.message : String(error) });
	});
});
