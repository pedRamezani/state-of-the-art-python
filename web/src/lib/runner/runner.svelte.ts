import type { RunEvent, RunFile, RunRequest, RunStage, RunVersions } from './protocol';

/** The part of a web worker the runner needs. */
export interface WorkerLike {
	/** Called for every message from the worker. */
	onmessage: ((event: MessageEvent<RunEvent>) => void) | null;
	/** Called when the worker itself cannot start. */
	onerror: ((event: ErrorEvent) => void) | null;
	/** Send a request to the worker. */
	postMessage: (request: RunRequest) => void;
	/** Stop the worker at once. */
	terminate: () => void;
}

/** Everything the interface can show about a run. */
export type RunStatus = 'idle' | RunStage | 'done' | 'error' | 'stopped';

/** Runs Python in a background worker and exposes its progress as reactive state. */
export class PythonRunner {
	/** Current status. */
	status = $state<RunStatus>('idle');
	/** Printed text. */
	output = $state('');
	/** Why the last run failed. */
	error = $state('');
	/** The line that names the error, if Python raised it. */
	summary = $state('');
	/** Versions used by the last successful run. */
	versions = $state<RunVersions>();
	/** Files written by the last successful run. */
	files = $state.raw<RunFile[]>([]);

	#worker: WorkerLike | undefined;
	readonly #createWorker: () => WorkerLike;

	constructor(createWorker: () => WorkerLike) {
		this.#createWorker = createWorker;
	}

	/**
	 * Whether code is loading or running.
	 *
	 * @returns True while a run is in progress.
	 */
	get busy(): boolean {
		return ['loading', 'installing', 'running'].includes(this.status);
	}

	/**
	 * Run code, reusing the interpreter from an earlier run.
	 *
	 * @param request Code and requirements.
	 */
	run(request: RunRequest): void {
		if (this.busy) return;
		this.#clear();
		this.status = 'loading';
		this.#worker ??= this.#start();
		this.#worker.postMessage(request);
	}

	/** Stop a run. Python cannot be interrupted, so the whole worker is discarded. */
	stop(): void {
		if (!this.busy) return;
		this.dispose();
		this.status = 'stopped';
	}

	/** Forget everything, including the interpreter, so that the next run starts fresh. */
	reset(): void {
		this.dispose();
		this.#clear();
		this.status = 'idle';
	}

	/** Free the worker. */
	dispose(): void {
		this.#worker?.terminate();
		this.#worker = undefined;
	}

	/** Remove the results of the last run. */
	#clear(): void {
		this.output = '';
		this.error = '';
		this.summary = '';
		this.versions = undefined;
		this.files = [];
	}

	/**
	 * Create a worker and listen to it.
	 *
	 * @returns The worker.
	 */
	#start(): WorkerLike {
		const worker = this.#createWorker();
		worker.onmessage = ({ data }) => {
			this.#handle(data);
		};
		worker.onerror = (event) => {
			this.#handle({ type: 'error', message: event.message || 'Python could not be started.' });
			this.dispose();
		};
		return worker;
	}

	/**
	 * Apply an event from the worker.
	 *
	 * @param event The event.
	 */
	#handle(event: RunEvent): void {
		switch (event.type) {
			case 'stage':
				this.status = event.stage;
				break;
			case 'output':
				this.output += event.text;
				break;
			case 'done':
				this.status = 'done';
				this.versions = event.versions;
				this.files = event.files;
				break;
			case 'error':
				this.status = 'error';
				this.error = event.message;
				this.summary = event.summary ?? '';
				break;
		}
	}
}
