import type { RunEvent, RunRequest } from './protocol';
import type { WorkerLike } from './runner.svelte';

/** A worker for tests that records requests and lets the test answer. */
export class FakeWorker implements WorkerLike {
	onmessage: WorkerLike['onmessage'] = null;
	onerror: WorkerLike['onerror'] = null;
	/** Requests received so far. */
	requests: RunRequest[] = [];
	/** Whether the worker was stopped. */
	terminated = false;

	/**
	 * Record a request.
	 *
	 * @param request The request.
	 */
	postMessage(request: RunRequest): void {
		this.requests.push(request);
	}

	/** Record that the worker was stopped. */
	terminate(): void {
		this.terminated = true;
	}

	/**
	 * Send events to the page.
	 *
	 * @param events The events in order.
	 */
	emit(...events: RunEvent[]): void {
		for (const data of events) this.onmessage?.(new MessageEvent('message', { data }));
	}
}
