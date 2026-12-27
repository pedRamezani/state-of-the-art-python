import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { resolveCategories } from '../catalog';
import { FakeWorker } from '../runner/fake-worker';
import { testCatalog } from '../testing';
import type { Snippet } from '../data/types';
import JobList from './JobList.svelte';
import PackageMeta from './PackageMeta.svelte';
import ReleaseField from './ReleaseField.svelte';
import SnippetRunner from './SnippetRunner.svelte';

vi.mock('$app/paths', () => ({
	resolve: (route: string, parameters: { id: string }) => route.replace('[id]', parameters.id)
}));

const jobs = resolveCategories(testCatalog)[0]?.jobs ?? [];
const snippet: Snippet = {
	language: 'python',
	runtime: { kind: 'browser', requirements: ['alpha'] },
	code: "print('hello')",
	output: 'hello'
};
const html = '<pre>highlighted</pre>';

describe('JobList', () => {
	it('links picks and alternatives, and hides empty alternatives', () => {
		render(JobList, { jobs });
		expect(screen.getByRole('link', { name: 'ALPHA' })).toHaveAttribute('href', '/packages/alpha');
		expect(screen.getByText('You prefer SQL.')).toBeVisible();
		expect(screen.getAllByText('Consider instead')).toHaveLength(1);
	});
});

describe('PackageMeta', () => {
	it('says so when there are no numbers', () => {
		const pick = jobs[0]?.picks[0];
		if (!pick) throw new Error('missing test data');
		render(PackageMeta, { item: { ...pick, metadata: null } });
		expect(screen.getByText('Release data is not available yet.')).toBeVisible();
	});
});

describe('PackageMeta labels', () => {
	const pick = jobs[0]?.picks[0];
	if (!pick) throw new Error('missing test data');

	it('names Rust and leaves out unknown stars', () => {
		const metadata = pick.metadata && { ...pick.metadata, stars: null };
		render(PackageMeta, { item: { ...pick, rust: true, metadata } });
		expect(screen.getByText('Rust')).toBeVisible();
		expect(screen.queryByText('Stars')).toBeNull();
	});

	it('marks the standard library', () => {
		render(PackageMeta, { item: { ...pick, stdlib: true, metadata: null } });
		expect(screen.getByText('Part of Python, nothing to install.')).toBeVisible();
	});
});

describe('ReleaseField', () => {
	it('explains the drawing in words', () => {
		render(ReleaseField, { releases: [], now: '2026-12-27T00:00:00Z' });
		expect(screen.getByText(/One year of releases/)).toBeVisible();
	});
});

describe('SnippetRunner', () => {
	it('runs edited code and names the versions', async () => {
		const worker = new FakeWorker();
		render(SnippetRunner, { name: 'Alpha', snippet, html, createWorker: () => worker });
		expect(screen.getByText('Expected output')).toBeVisible();

		await fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
		await fireEvent.input(screen.getByRole('textbox'), { target: { value: 'print(2)' } });
		await fireEvent.click(screen.getByRole('button', { name: 'Run' }));
		expect(worker.requests).toEqual([{ code: 'print(2)', requirements: ['alpha'] }]);

		worker.emit(
			{ type: 'output', text: '2' },
			{ type: 'done', versions: { python: '3.14.0', packages: { alpha: '1.0' } } }
		);
		expect(await screen.findByText(/with alpha 1.0, Python 3.14.0/)).toBeVisible();
		expect(screen.getByLabelText('Output')).toHaveTextContent('2');

		await fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
		expect(screen.queryByRole('textbox')).toBeNull();
	});

	it('can be stopped', async () => {
		const worker = new FakeWorker();
		render(SnippetRunner, { name: 'Alpha', snippet, html, createWorker: () => worker });
		await fireEvent.click(screen.getByRole('button', { name: 'Run' }));
		await fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
		expect(worker.terminated).toBe(true);
		expect(screen.getByRole('status')).toHaveTextContent('Stopped.');
	});

	it('shows recorded output without a run button', () => {
		const recorded: Snippet = {
			...snippet,
			runtime: { kind: 'recorded', reason: 'It is a native program.' }
		};
		render(SnippetRunner, { name: 'Alpha', snippet: recorded, html });
		expect(screen.getByText(/Recorded output. It is a native program./)).toBeVisible();
		expect(screen.queryByRole('button')).toBeNull();
	});

	it('does not claim output for an example', () => {
		const example: Snippet = {
			...snippet,
			runtime: { kind: 'example', reason: 'It needs a cluster.' },
			output: null
		};
		render(SnippetRunner, { name: 'Alpha', snippet: example, html });
		expect(screen.getByText('Not run. It needs a cluster.')).toBeVisible();
		expect(screen.queryByLabelText('Output')).toBeNull();
		expect(screen.queryByRole('button')).toBeNull();
	});
});
