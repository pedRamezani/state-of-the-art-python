/// <reference lib="webworker" />
import { loadPyodide, version, type PyodideAPI } from 'pyodide';
import explain from './explain.py?raw';
import prepare from './prepare.py?raw';
import type { RunEvent, RunFailure, RunFile, RunRequest, RunVersions } from './protocol';

const WORKSPACE = '/home/pyodide/snippet';
const MAX_FILES = 20;

/** The part of Pyodide's file system that is used. Its own types need a package that is not installed. */
interface FileSystem {
	/** List a directory. */
	readdir: (path: string) => string[];
	/** Describe a file. */
	stat: (path: string) => { mode: number };
	/** Check whether a mode belongs to a directory. */
	isDir: (mode: number) => boolean;
	/** Read a file. */
	readFile: (path: string) => Uint8Array<ArrayBuffer>;
}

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
 * Collect the files that the code wrote.
 *
 * @param fs Pyodide's file system.
 * @param directory Directory to read, relative to the workspace.
 * @returns The files, those in subdirectories included.
 */
function collectFiles(fs: FileSystem, directory = ''): RunFile[] {
	const names = fs
		.readdir(`${WORKSPACE}/${directory}`)
		.filter((name) => !name.startsWith('.') && name !== '__pycache__');
	return names
		.flatMap((item): RunFile[] => {
			const name = `${directory}${item}`;
			const path = `${WORKSPACE}/${name}`;
			const { mode } = fs.stat(path);
			if (fs.isDir(mode)) return collectFiles(fs, `${name}/`);
			return [{ name, data: fs.readFile(path) }];
		})
		.slice(0, MAX_FILES);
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
	await pyodide.runPythonAsync(prepare, { globals: pyodide.toPy({}) as never });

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
	send({
		type: 'done',
		versions: JSON.parse(versions) as RunVersions,
		files: collectFiles(pyodide.FS as FileSystem)
	});
}

/**
 * Describe an error the way Python does.
 *
 * @param error What was thrown while running.
 * @returns The traceback without Pyodide's own frames, or the message of an error outside Python.
 */
async function describe(error: unknown): Promise<RunFailure> {
	const message = error instanceof Error ? error.message : String(error);
	try {
		const pyodide = await getRuntime();
		if (!(error instanceof pyodide.ffi.PythonError)) return { message };
		const report = pyodide.runPython(explain, { globals: pyodide.toPy({}) as never }) as string;
		return JSON.parse(report) as RunFailure;
	} catch {
		return { message };
	}
}

self.addEventListener('message', (event: MessageEvent<RunRequest>) => {
	run(event.data).catch(async (error: unknown) => {
		send({ type: 'error', ...(await describe(error)) });
	});
});
