/** Asks the worker to run code. */
export interface RunRequest {
	/** Python source code. */
	code: string;
	/** Packages to install first. */
	requirements: string[];
}

/** What the worker is doing before the code runs. */
export type RunStage = 'loading' | 'installing' | 'running';

/** Versions the code ran on. */
export interface RunVersions {
	/** Python version. */
	python: string;
	/** Installed version of each required package. */
	packages: Record<string, string>;
}

/** Messages sent by the worker. */
export type RunEvent =
	| { type: 'stage'; stage: RunStage }
	| { type: 'output'; text: string }
	| { type: 'done'; versions: RunVersions }
	| { type: 'error'; message: string };
