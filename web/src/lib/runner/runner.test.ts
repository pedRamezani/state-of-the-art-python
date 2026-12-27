import { beforeEach, expect, it } from 'vitest';
import { FakeWorker } from './fake-worker';
import type { RunRequest } from './protocol';
import { PythonRunner } from './runner.svelte';

const REQUEST: RunRequest = { code: 'print(1)', requirements: ['alpha'] };
const FILES = [{ name: 'a.txt', data: new Uint8Array([97]) }];
const VERSIONS = { python: '3.14.0', packages: { alpha: '1.0' } };

let workers: FakeWorker[];
let runner: PythonRunner;

beforeEach(() => {
	workers = [];
	runner = new PythonRunner(() => {
		const worker = new FakeWorker();
		workers.push(worker);
		return worker;
	});
});

it('starts no worker before the first run', () => {
	expect(workers).toHaveLength(0);
	expect(runner.status).toBe('idle');
});

it('reports progress, output and versions', () => {
	runner.run(REQUEST);
	expect(runner.busy).toBe(true);
	workers[0]?.emit({ type: 'stage', stage: 'running' }, { type: 'output', text: '1' });
	workers[0]?.emit({ type: 'output', text: '2\n' });
	expect(runner.status).toBe('running');
	workers[0]?.emit({ type: 'done', versions: VERSIONS, files: FILES });
	expect(runner.output).toBe('12\n');
	expect(runner.versions).toEqual(VERSIONS);
	expect(runner.files).toEqual(FILES);
	expect(runner.busy).toBe(false);
});

it('ignores a second run while busy, then reuses the worker', () => {
	runner.run(REQUEST);
	runner.run(REQUEST);
	expect(workers[0]?.requests).toHaveLength(1);
	workers[0]?.emit({ type: 'done', versions: VERSIONS, files: FILES });
	runner.run(REQUEST);
	expect(workers).toHaveLength(1);
	expect(runner.output).toBe('');
});

it('keeps output printed before an error, and forgets the error in the next run', () => {
	runner.run(REQUEST);
	workers[0]?.emit({ type: 'output', text: '1' }, { type: 'error', message: 'ValueError' });
	expect(runner.status).toBe('error');
	expect([runner.output, runner.error]).toEqual(['1', 'ValueError']);
	runner.run(REQUEST);
	expect([runner.output, runner.error]).toEqual(['', '']);
});

it('discards the worker when stopped', () => {
	runner.stop();
	expect(runner.status).toBe('idle');
	runner.run(REQUEST);
	runner.stop();
	expect(workers[0]?.terminated).toBe(true);
	expect(runner.status).toBe('stopped');
	runner.run(REQUEST);
	expect(workers).toHaveLength(2);
});

it('recovers when the worker cannot start', () => {
	runner.run(REQUEST);
	workers[0]?.onerror?.(new ErrorEvent('error'));
	expect(runner.status).toBe('error');
	expect(runner.error).toBe('Python could not be started.');
	expect(workers[0]?.terminated).toBe(true);
});

it('starts over after a reset', () => {
	runner.run(REQUEST);
	workers[0]?.emit({ type: 'done', versions: VERSIONS, files: FILES });
	runner.reset();
	expect(workers[0]?.terminated).toBe(true);
	expect([runner.status, runner.output, runner.files]).toEqual(['idle', '', []]);
	runner.run(REQUEST);
	expect(workers).toHaveLength(2);
});
