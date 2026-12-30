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

/** What is known about a package's version before its snippet runs. */
export interface RunVersion {
	/** Name of the package, as the snippet requires it. */
	requirement: string;
	/** Latest version, as listed on the page. */
	listed: string;
	/** Version that ships with Pyodide. Without one, the run takes the package from PyPI. */
	bundled: string | undefined;
	/** Version of Pyodide. */
	pyodide: string;
	/** The package's page on PyPI. The page of a version is one level below. */
	project: string;
}

/** A file the code wrote. */
export interface RunFile {
	/** Path relative to the working directory. */
	name: string;
	/** Contents. */
	data: Uint8Array<ArrayBuffer>;
}

/** Why a run failed. */
export interface RunFailure {
	/** The traceback, or the message of an error outside Python. */
	message: string;
	/** The line of the traceback that names the error. Errors outside Python have none. */
	summary?: string;
}

/** Messages sent by the worker. */
export type RunEvent =
	| { type: 'stage'; stage: RunStage }
	| { type: 'output'; text: string }
	| { type: 'done'; versions: RunVersions; files: RunFile[] }
	| ({ type: 'error' } & RunFailure);
