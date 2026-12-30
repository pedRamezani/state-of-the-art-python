import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveCategories } from '../catalog';
import { restoreInstallers } from '../installer.svelte';
import { FakeWorker } from '../runner/fake-worker';
import { readFragment, writeFragment } from '../share';
import { testCatalog } from '../testing';
import type { Snippet } from '../data/types';
import { EditorView } from '@codemirror/view';
import CodeExample from './CodeExample.svelte';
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
	it('links jobs, picks and alternatives, and hides empty alternatives', () => {
		render(JobList, { jobs });
		expect(screen.getByRole('link', { name: 'Transform tables' })).toHaveAttribute(
			'href',
			'/jobs/transform'
		);
		expect(screen.getByRole('link', { name: 'ALPHA' })).toHaveAttribute('href', '/packages/alpha');
		expect(screen.getByText('You prefer SQL.')).toBeVisible();
		expect(screen.getAllByText('Consider instead')).toHaveLength(1);
	});

	it('says when to choose each of two picks', () => {
		const [job] = jobs;
		const [pick] = job?.picks ?? [];
		if (!job || !pick) throw new Error('missing test data');
		const picks = ['One', 'Two'].map((name) => ({ ...pick, id: name, name, when: `If ${name}.` }));
		render(JobList, { jobs: [{ ...job, picks }] });
		expect(screen.getByText('If One.')).toBeVisible();
		expect(screen.getByText('If Two.')).toBeVisible();
	});
});

describe('CodeExample', () => {
	it('copies the code, and says what its package page adds', async () => {
		const writeText = vi.fn(() => Promise.resolve());
		vi.stubGlobal('navigator', { clipboard: { writeText } });
		const props = { id: 'alpha', name: 'Alpha', code: snippet.code, html };
		const { rerender } = render(CodeExample, { ...props, kind: 'browser' });
		await fireEvent.click(screen.getByRole('button', { name: 'Copy the Alpha code' }));
		expect(writeText).toHaveBeenCalledWith(snippet.code);
		vi.unstubAllGlobals();
		for (const [kind, name] of [
			['browser', 'Run or edit it in your browser on the Alpha page'],
			['recorded', 'See its recorded output on the Alpha page'],
			['example', 'See why it was not run on the Alpha page']
		] as const) {
			await rerender({ kind });
			expect(screen.getByRole('link', { name })).toHaveAttribute('href', '/packages/alpha');
		}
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

	it('shows the license only where asked, with the terms its name does not cover', () => {
		const license = {
			name: 'Apache-2.0',
			note: 'Not the weights.',
			url: 'https://example.com/terms'
		};
		const item = { ...pick, license };
		const { unmount } = render(PackageMeta, { item });
		expect(screen.queryByText('Apache-2.0')).toBeNull();
		unmount();
		render(PackageMeta, { item, withLicense: true });
		expect(screen.getByText('Apache-2.0')).toBeVisible();
		expect(screen.getByText(/Not the weights/)).toBeVisible();
		expect(screen.getByRole('link', { name: 'Read the terms' })).toHaveAttribute(
			'href',
			license.url
		);
	});

	it('links a reviewed license, and says so if none is clear', async () => {
		const url = 'https://example.com/license';
		const { rerender } = render(PackageMeta, {
			item: { ...pick, license: { name: 'BSD-2-Clause', note: null, url } },
			withLicense: true
		});
		expect(screen.getByRole('link', { name: 'BSD-2-Clause' })).toHaveAttribute('href', url);
		await rerender({ item: { ...pick, license: { name: null, note: null, url: null } } });
		expect(screen.getByText('Not clearly stated')).toBeVisible();
	});

	it('names a status only if the project has ended', async () => {
		const withStatus = (status: 'archived' | 'inactive' | null): typeof pick => ({
			...pick,
			metadata: pick.metadata && { ...pick.metadata, status }
		});
		const { rerender } = render(PackageMeta, { item: withStatus(null) });
		expect(screen.queryByText('Status')).toBeNull();
		await rerender({ item: withStatus('archived') });
		expect(screen.getByText('Archived on GitHub')).toBeVisible();
		await rerender({ item: withStatus('inactive') });
		expect(screen.getByText('Declared inactive')).toBeVisible();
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
		await fireEvent.click(screen.getByRole('button', { name: 'Copy command' }));
		expect(writeText).toHaveBeenCalledWith('pip install alpha');
		expect(await screen.findByText('Copied')).toBeVisible();
		vi.unstubAllGlobals();
	});

	it('says so when copying is blocked', async () => {
		vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.reject(new Error()) } });
		render(InstallCommand, { commands });
		await fireEvent.click(screen.getByRole('button', { name: 'Copy command' }));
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
	afterEach(() => {
		delete document.documentElement.dataset.apple;
		history.replaceState(null, '', '/');
		vi.unstubAllGlobals();
	});

	it('runs edited code and names the versions', async () => {
		const worker = new FakeWorker();
		render(SnippetRunner, {
			id: 'alpha',
			name: 'Alpha',
			snippet,
			html,
			createWorker: () => worker
		});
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
		expect(screen.getByRole('img', { name: 'Chart in b.svg' })).toBeVisible();
		expect(screen.getByTitle('Chart in c.html')).toHaveAttribute('sandbox', 'allow-scripts');

		await fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
		expect(screen.queryByRole('textbox')).toBeNull();
		expect(screen.getByText('Expected output')).toBeVisible();
		expect(worker.terminated).toBe(true);
	});

	it('brings back the code that a reset removed', async () => {
		const createWorker = (): FakeWorker => new FakeWorker();
		render(SnippetRunner, { id: 'alpha', name: 'Alpha', snippet, html, createWorker });
		const click = (name: string, detail = 1): Promise<boolean> =>
			fireEvent.click(screen.getByRole('button', { name }), { detail });
		await click('Edit');
		const editor = EditorView.findFromDOM(await screen.findByRole('textbox'));
		editor?.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: 'print(2)' } });
		await tick();
		await click('Reset');
		expect(screen.getByText('Your changes were removed.')).toBeVisible();
		await click('Edit');
		await click('Undo reset');
		expect(await screen.findByRole('textbox')).toHaveTextContent('print(2)');
		expect(screen.queryByRole('button', { name: 'Undo reset' })).toBeNull();
	});

	it('keeps the editor open after a double-click on Edit, and the output if nothing changed', async () => {
		const worker = new FakeWorker();
		const createWorker = (): FakeWorker => worker;
		render(SnippetRunner, { id: 'alpha', name: 'Alpha', snippet, html, createWorker });
		await fireEvent.click(screen.getByRole('button', { name: 'Run' }));
		worker.emit(
			{ type: 'output', text: 'kept' },
			{ type: 'done', versions: { python: '3.14.0', packages: {} }, files: [] }
		);
		await fireEvent.click(screen.getByRole('button', { name: 'Edit' }), { detail: 1 });
		await fireEvent.click(screen.getByRole('button', { name: 'Reset' }), { detail: 2 });
		expect(await screen.findByRole('textbox')).toBeVisible();
		await fireEvent.click(screen.getByRole('button', { name: 'Reset' }), { detail: 1 });
		expect(screen.queryByRole('textbox')).toBeNull();
		expect(screen.getByLabelText('Output')).toHaveTextContent('kept');
		expect(screen.queryByText('Your changes were removed.')).toBeNull();
	});

	it('can be stopped', async () => {
		const worker = new FakeWorker();
		render(SnippetRunner, {
			id: 'alpha',
			name: 'Alpha',
			snippet,
			html,
			createWorker: () => worker
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Run' }));
		await fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
		expect(worker.terminated).toBe(true);
		expect(screen.getByText('Stopped.')).toBeVisible();
	});

	it('shows recorded output without a run button', () => {
		const recorded: Snippet = {
			...snippet,
			runtime: { kind: 'recorded', reason: 'It is a native program.' }
		};
		render(SnippetRunner, { id: 'alpha', name: 'Alpha', snippet: recorded, html });
		expect(screen.getByText(/Recorded output. It is a native program./)).toBeVisible();
		expect(screen.queryByRole('button', { name: 'Run' })).toBeNull();
		expect(screen.queryByRole('link', { name: /Open in marimo/ })).toBeNull();
		expect(screen.getByRole('button', { name: 'Copy code' })).toBeVisible();
	});

	it('shows the recorded chart until the code runs', async () => {
		const chart: Snippet = { ...snippet, figure: { file: 'a.svg', alt: 'A line.' } };
		const createWorker = (): FakeWorker => new FakeWorker();
		render(SnippetRunner, {
			id: 'alpha',
			name: 'Alpha',
			snippet: chart,
			html,
			figureUrl: '/a.svg',
			createWorker
		});
		expect(screen.getByRole('img', { name: 'A line.' })).toBeVisible();
		await fireEvent.click(screen.getByRole('button', { name: 'Run' }));
		expect(screen.queryByRole('img', { name: 'A line.' })).toBeNull();
	});

	it('does not claim output for an example', () => {
		const example: Snippet = {
			...snippet,
			runtime: { kind: 'example', reason: 'It needs a cluster.' },
			output: null
		};
		render(SnippetRunner, { id: 'alpha', name: 'Alpha', snippet: example, html });
		expect(screen.getByText('Not run. It needs a cluster.')).toBeVisible();
		expect(screen.queryByLabelText('Output')).toBeNull();
		expect(screen.queryByRole('button', { name: 'Run' })).toBeNull();
	});

	it('links the version that runs, before and after the run, and explains it', async () => {
		const worker = new FakeWorker();
		const version = {
			requirement: 'alpha',
			listed: '2.0',
			bundled: '1.0',
			pyodide: '314.0.0',
			project: 'https://pypi.org/project/alpha/'
		};
		const props = { id: 'alpha', name: 'Alpha', snippet, html, createWorker: () => worker };
		const { rerender } = render(SnippetRunner, { ...props, version });
		expect(screen.getByRole('link', { name: 'Alpha 1.0' })).toHaveAttribute(
			'href',
			'https://pypi.org/project/alpha/1.0/'
		);
		const reason = screen.getByText(/This version comes with/);
		expect(reason).not.toBeVisible();
		await fireEvent.click(screen.getByRole('button', { name: 'Why?', expanded: false }));
		expect(reason).toBeVisible();
		expect(screen.getByRole('link', { name: 'See all packages in Pyodide' })).toHaveAttribute(
			'href',
			'https://pyodide.org/en/314.0.0/usage/packages-in-pyodide.html'
		);

		await rerender({ version: { ...version, bundled: undefined } });
		expect(screen.queryByRole('button', { name: 'Why?' })).toBeNull();
		await fireEvent.click(screen.getByRole('button', { name: 'Run' }));
		const versions = { python: '3.14.0', packages: { alpha: '1.5' } };
		worker.emit({ type: 'done', versions, files: [] });
		expect(await screen.findByRole('link', { name: 'Alpha 1.5' })).toBeVisible();
		expect(screen.getByText(/took the newest version from PyPI/)).toBeInTheDocument();

		await rerender({ version: { ...version, listed: '1.5' } });
		expect(screen.queryByRole('link', { name: 'Alpha 1.5' })).toBeNull();
	});

	it('runs with the shortcut before the code is edited', async () => {
		const worker = new FakeWorker();
		render(SnippetRunner, {
			id: 'alpha',
			name: 'Alpha',
			snippet,
			html,
			createWorker: () => worker
		});
		await fireEvent.keyDown(document.body, { key: 'Enter' });
		expect(worker.requests).toHaveLength(0);
		await fireEvent.keyDown(document.body, { key: 'Enter', ctrlKey: true });
		expect(worker.requests).toHaveLength(1);
		expect(screen.getByRole('button', { name: 'Stop' })).toBeVisible();
	});

	it('links the code to marimo, and says that it is another site', () => {
		render(SnippetRunner, { id: 'alpha', name: 'Alpha', snippet, html });
		const link = screen.getByRole('link', {
			name: /^Open in marimo\s*, on marimo\.app, another site, which runs this code$/
		});
		expect(link).toHaveAttribute('href', expect.stringMatching(/^https:\/\/marimo\.app\/#code\//));
	});

	it('leaves the shortcut alone when the Run button is out of view', async () => {
		const createWorker = vi.fn(() => new FakeWorker());
		render(SnippetRunner, { id: 'alpha', name: 'Alpha', snippet, html, createWorker });
		const button = screen.getByRole('button', { name: 'Run' });
		vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, -500, 80, 44));
		await fireEvent.keyDown(document.body, { key: 'Enter', ctrlKey: true });
		expect(createWorker).not.toHaveBeenCalled();
	});

	it.each([
		{ place: 'in view', top: 100, scrolls: 1 },
		{ place: 'out of view', top: -500, scrolls: 0 }
	])('scrolls $scrolls times to an error while Run is $place', async ({ top, scrolls }) => {
		const scroll = vi.spyOn(Element.prototype, 'scrollIntoView');
		const worker = new FakeWorker();
		render(SnippetRunner, {
			id: 'alpha',
			name: 'Alpha',
			snippet,
			html,
			createWorker: () => worker
		});
		const button = screen.getByRole('button', { name: 'Run' });
		vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, top, 80, 44));
		await fireEvent.click(button);
		worker.emit({ type: 'error', message: 'ValueError: no' });
		await screen.findByLabelText('Error');
		expect(scroll).toHaveBeenCalledTimes(scrolls);
	});

	it('shows an error apart from the output', async () => {
		const worker = new FakeWorker();
		render(SnippetRunner, {
			id: 'alpha',
			name: 'Alpha',
			snippet,
			html,
			createWorker: () => worker
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Run' }));
		worker.emit(
			{ type: 'output', text: '1\n' },
			{ type: 'error', message: 'Traceback\nValueError: no', summary: 'ValueError: no' }
		);
		expect(await screen.findByLabelText('Error')).toHaveTextContent('ValueError: no');
		expect(screen.getByLabelText('Output')).toHaveTextContent('1');
		expect(screen.getByText('The code stopped with an error.').tagName).toBe('STRONG');
		expect(screen.getByText('ValueError: no')).toBeVisible();
		await fireEvent.click(screen.getByRole('button', { name: 'Run' }));
		worker.emit({ type: 'error', message: 'ValueError: no' });
		expect(await screen.findByLabelText('Error')).toBeVisible();
		expect(screen.queryByLabelText('Output')).toBeNull();
	});

	it('opens shared code without running it, and shares it again', async () => {
		const writeText = vi.fn(() => Promise.resolve());
		document.documentElement.dataset.apple = '';
		vi.stubGlobal('navigator', { clipboard: { writeText } });
		history.replaceState(null, '', `/${writeFragment('print(3)') ?? ''}`);
		const createWorker = vi.fn(() => new FakeWorker());
		render(SnippetRunner, { id: 'alpha', name: 'Alpha', snippet, html, createWorker });
		const editor = await screen.findByRole('textbox');
		expect(editor).toHaveTextContent('print(3)');
		expect(editor).not.toHaveFocus();
		expect(screen.getByText(/came with the link/)).toBeVisible();
		expect(editor).toHaveAccessibleDescription(
			'Press Esc, then Tab to leave the editor. Tab indents. Command+Enter runs the code.'
		);
		expect(screen.getByText(/Expected output of the original code/)).toBeVisible();
		expect(createWorker).not.toHaveBeenCalled();

		await fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
		expect(writeText).toHaveBeenLastCalledWith('print(3)');
		await fireEvent.click(screen.getByRole('button', { name: 'Share' }));
		expect(await screen.findByText('Link to your code copied')).toBeVisible();
		expect(writeText).toHaveBeenLastCalledWith(
			`${location.origin}/packages/alpha${writeFragment('print(3)') ?? ''}`
		);

		await fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
		expect(location.hash).toBe('');
	});

	it('shows the original when a link is damaged', () => {
		history.replaceState(null, '', '/#code=broken');
		render(SnippetRunner, { id: 'alpha', name: 'Alpha', snippet, html });
		expect(screen.getByText(/damaged or too long/)).toBeVisible();
		expect(screen.queryByRole('textbox')).toBeNull();
	});

	it('keeps edits in the address, unless they are too long for it', async () => {
		vi.stubGlobal('navigator', { clipboard: {} });
		render(SnippetRunner, { id: 'alpha', name: 'Alpha', snippet, html });
		await fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
		const editor = EditorView.findFromDOM(await screen.findByRole('textbox'));
		editor?.dispatch({ changes: { from: 0, insert: '# mine\n' } });
		await vi.waitFor(() => {
			expect(readFragment(location.hash)).toBe(`# mine\n${snippet.code}`);
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Share' }));
		expect(await screen.findByText(/Copying is blocked/)).toBeVisible();
		editor?.dispatch({ changes: { from: 0, insert: '#'.repeat(50_000) } });
		await vi.waitFor(() => {
			expect(location.hash).toBe('');
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Share' }));
		expect(await screen.findByText(/too long for a link/)).toBeVisible();
	});
});
