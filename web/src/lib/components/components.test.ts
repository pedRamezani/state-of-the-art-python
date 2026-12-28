import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveCategories } from '../catalog';
import { FakeWorker } from '../runner/fake-worker';
import { restoreInstallers } from '../installer.svelte';
import { testCatalog } from '../testing';
import type { Snippet } from '../data/types';
import { EditorView } from '@codemirror/view';
import InstallCommand from './InstallCommand.svelte';
import KnownPackage from './KnownPackage.svelte';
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
	output: 'hello',
	figure: null
};
const FILES = ['data/a.xlsx', 'b.svg', 'c.html'].map((name) => ({
	name,
	data: new Uint8Array([97])
}));
const html = '<pre>highlighted</pre>';

describe('KnownPackage', () => {
	it('says when to switch, when to stay and what does not fit', () => {
		const known = testCatalog.known[0];
		const pick = resolveCategories(testCatalog)[1]?.jobs[0]?.picks[0];
		if (!known || !pick) throw new Error('The test catalog has no known package.');
		render(KnownPackage, { known, pick });
		expect(screen.getByRole('link', { name: 'GAMMA' })).toHaveAttribute('href', '/packages/gamma');
		for (const text of ['If you want speed.', 'If it works.', 'Not a perfect fit.']) {
			expect(screen.getByText(text)).toBeVisible();
		}
	});
});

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

	it('names languages and leaves out unknown stars', () => {
		const metadata = pick.metadata && { ...pick.metadata, stars: null };
		render(PackageMeta, { item: { ...pick, built_with: ['Cython', 'C'], metadata } });
		expect(screen.getByText('Cython, C')).toBeVisible();
		expect(screen.queryByText('Stars')).toBeNull();
	});

	it('marks the standard library', () => {
		render(PackageMeta, { item: { ...pick, stdlib: true, metadata: null } });
		expect(screen.getByText('Part of Python, nothing to install.')).toBeVisible();
	});
});

describe('InstallCommand', () => {
	const commands = [
		{ label: 'uv', command: 'uv add alpha' },
		{ label: 'pip', command: 'pip install alpha' }
	];
	const ownInstallers = ['macOS and Linux', 'Windows', 'pip'].map((label) => ({
		label,
		command: `${label} command`
	}));
	const pressed = (): string | null =>
		screen.getByRole('button', { pressed: true }).textContent.trim();

	beforeEach(() => {
		localStorage.clear();
		restoreInstallers();
	});

	it('copies the chosen command', async () => {
		const writeText = vi.fn(() => Promise.resolve());
		vi.stubGlobal('navigator', { clipboard: { writeText } });
		render(InstallCommand, { commands });
		await fireEvent.click(screen.getByRole('button', { name: 'pip' }));
		await fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
		expect(writeText).toHaveBeenCalledWith('pip install alpha');
		expect(await screen.findByText('Copied.')).toBeVisible();
		vi.unstubAllGlobals();
	});

	it('says so when copying is blocked', async () => {
		vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.reject(new Error()) } });
		render(InstallCommand, { commands });
		await fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
		expect(await screen.findByText(/Copying is blocked/)).toBeVisible();
		vi.unstubAllGlobals();
	});

	it('applies the choice to packages that offer it, and keeps it on those that do not', async () => {
		const first = render(InstallCommand, { commands });
		await fireEvent.click(screen.getByRole('button', { name: 'pip' }));
		first.unmount();

		const second = render(InstallCommand, { commands: ownInstallers });
		expect(pressed()).toBe('pip');
		await fireEvent.click(screen.getByRole('button', { name: 'Windows' }));
		expect(pressed()).toBe('Windows');
		second.unmount();

		render(InstallCommand, { commands });
		expect(pressed()).toBe('pip');
		expect(localStorage.getItem('installers')).toBe('["Windows","pip"]');
	});

	it('recommends the first command when the stored choice is damaged', async () => {
		localStorage.setItem('installers', '{');
		render(InstallCommand, { commands });
		await tick();
		expect(pressed()).toBe('uv');
	});

	it('still switches when storage is blocked', async () => {
		const blocked = (): never => {
			throw new Error('blocked');
		};
		vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
		const first = render(InstallCommand, { commands });
		await fireEvent.click(screen.getByRole('button', { name: 'pip' }));
		expect(pressed()).toBe('pip');
		first.unmount();
		render(InstallCommand, { commands });
		expect(pressed()).toBe('pip');
		vi.restoreAllMocks();
	});

	it('shows nothing for the standard library', () => {
		render(InstallCommand, { commands: [] });
		expect(screen.queryByRole('button')).toBeNull();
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
		const editor = EditorView.findFromDOM(await screen.findByRole('textbox'));
		editor?.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: 'print(2)' } });
		await fireEvent.click(screen.getByRole('button', { name: 'Run' }));
		expect(worker.requests).toEqual([{ code: 'print(2)', requirements: ['alpha'] }]);

		worker.emit(
			{ type: 'output', text: '2' },
			{ type: 'done', versions: { python: '3.14.0', packages: { alpha: '1.0' } }, files: FILES }
		);
		expect(await screen.findByText(/with alpha 1.0, Python 3.14.0/)).toBeVisible();
		expect(screen.getByLabelText('Output')).toHaveTextContent('2');

		expect(screen.getByRole('link', { name: 'Download data/a.xlsx' })).toHaveAttribute(
			'download',
			'a.xlsx'
		);
		expect(screen.getByRole('img')).toHaveAttribute('alt', 'Chart in b.svg');
		expect(screen.getByTitle('Chart in c.html')).toHaveAttribute('sandbox', 'allow-scripts');

		await fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
		expect(screen.queryByRole('textbox')).toBeNull();
		expect(screen.getByText('Expected output')).toBeVisible();
		expect(worker.terminated).toBe(true);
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

	it('shows the recorded chart until the code runs', async () => {
		const chart: Snippet = { ...snippet, figure: { file: 'a.svg', alt: 'A line.' } };
		const createWorker = (): FakeWorker => new FakeWorker();
		render(SnippetRunner, {
			name: 'Alpha',
			snippet: chart,
			html,
			figureUrl: '/a.svg',
			createWorker
		});
		expect(screen.getByRole('img', { name: 'A line.' })).toBeVisible();
		await fireEvent.click(screen.getByRole('button', { name: 'Run' }));
		expect(screen.queryByRole('img')).toBeNull();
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
