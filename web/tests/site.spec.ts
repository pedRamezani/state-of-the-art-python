import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator } from '@playwright/test';
import catalog from '../src/lib/data/catalog.json' with { type: 'json' };

const browserPackages = catalog.packages.filter((item) => item.snippet.runtime.kind === 'browser');

for (const path of [
	'/',
	'/stacks/',
	'/start/',
	'/?q=beautifulsoup',
	'/packages/polars/',
	'/packages/uv/',
	'/packages/celery/',
	'/packages/marker/',
	'/packages/pytorch/',
	'/packages/logging/',
	'/categories/dataframes/',
	'/jobs/check-types/',
	'/jobs/compute-with-arrays/',
	'/jobs/search-by-meaning/'
]) {
	test(`${path} is accessible and fits a phone`, async ({ page }) => {
		await page.goto(path);
		expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
		await page.setViewportSize({ width: 375, height: 800 });
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		);
		expect(overflow).toBe(0);
	});
}

for (const path of [
	'/',
	'/stacks/',
	'/start/',
	'/?q=beautifulsoup',
	'/packages/altair/',
	'/packages/uv/',
	'/categories/dataframes/',
	'/jobs/check-types/'
]) {
	test(`${path} is accessible in dark mode`, async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'dark' });
		await page.goto(path);
		expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
	});
}

test('a chosen mode survives a reload', async ({ page }) => {
	const background = (): Promise<string> =>
		page.evaluate(() => getComputedStyle(document.body).backgroundColor);
	await page.goto('/');
	const light = await background();
	await page.getByRole('button', { name: 'Dark mode' }).click();
	const dark = await background();
	expect(dark).not.toBe(light);
	await page.reload();
	expect(await background()).toBe(dark);
	await expect(page.getByRole('button', { name: 'Dark mode', pressed: true })).toBeVisible();
});

test('a chosen installer survives a reload and applies to every package', async ({ page }) => {
	const chosen = page.getByRole('group', { name: 'Installer' }).locator('[aria-pressed=true]');
	const choose = (name: string): Promise<void> =>
		page.getByRole('group', { name: 'Installer' }).getByRole('button', { name }).click();
	await page.goto('/packages/polars/');
	await expect(chosen).toHaveText('uv');
	await choose('pip');
	await expect(chosen).toHaveText('pip');
	await page.reload();
	await expect(chosen).toHaveText('pip');

	await page.goto('/packages/uv/');
	await expect(chosen).toHaveText('pip');
	await choose('Windows');
	await expect(page.getByLabel('Command', { exact: true })).toContainText('install.ps1');
	await page.reload();
	await expect(chosen).toHaveText('Windows');
	await page.goto('/packages/polars/');
	await expect(chosen).toHaveText('pip');
});

test('a long command can be read with the keyboard', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 800 });
	await page.goto('/packages/pixi/');
	await page.getByRole('button', { name: 'Windows' }).click();
	const command = page.getByLabel('Command', { exact: true });
	const hidden = (): Promise<number> =>
		command.evaluate((element) =>
			Math.round(element.scrollWidth - element.clientWidth - element.scrollLeft)
		);
	expect(await hidden()).toBeGreaterThan(0);
	await command.focus();
	for (let press = 0; press < 30; press++) await page.keyboard.press('ArrowRight');
	await expect.poll(hidden).toBeLessThanOrEqual(1);
});

test('a package page says what else one system needs', async ({ page }) => {
	await page.goto('/packages/lightgbm/');
	await expect(page.getByText(/^On macOS, .* brew install libomp$/)).toBeVisible();
});

test('an alternative names and links the picks', async ({ page }) => {
	await page.goto('/packages/mypy/');
	const use = page.getByRole('listitem').filter({ hasText: 'An alternative to' });
	await expect(use).toContainText('An alternative to ty or Pyrefly. If you');
	await use.getByRole('link', { name: 'Pyrefly' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Pyrefly' })).toBeVisible();
});

test('a package page shows its license terms and when each use was reviewed', async ({ page }) => {
	await page.goto('/packages/marker/');
	await expect(page.getByText('Apache-2.0', { exact: true })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Read the terms' })).toBeVisible();
	await expect(page.getByText(/^Reviewed \d+ \w+ \d{4}$/)).toBeVisible();
});

test('the homepage leads to a stack, whose command can be copied', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.goto('/');
	await page.getByRole('link', { name: 'See what you need' }).click();
	await expect(page).toHaveURL('/stacks/');
	const stack = page.getByRole('region', { name: 'Command-line tool' });
	await stack.getByRole('button', { name: /^Copy command for .* while you develop$/ }).click();
	await expect(stack.getByText('Copied')).toBeVisible();
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
		'uv add --dev pytest ruff'
	);
	await stack.getByRole('link', { name: 'Typer' }).click();
	await expect(page).toHaveURL('/packages/typer/');
});

test('the homepage leads newcomers to their first program', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('main').getByRole('link', { name: 'Start here' }).click();
	await expect(page).toHaveURL('/start/');
	const installer = page.getByRole('group', { name: 'Installer' });
	await expect(installer.getByRole('button')).toHaveText(['macOS and Linux', 'Windows']);
	await page.getByRole('link', { name: 'one job' }).click();
	await expect(page).toHaveURL('/#jobs');
});

test('"All packages" shows the jobs, and going back restores the search', async ({ page }) => {
	const position = (): Promise<number> => page.evaluate(() => scrollY);
	await page.goto('/?category=dataframes');
	await expect.poll(position).toBeGreaterThan(0);
	const link = page.locator('#jobs .pick a').nth(2);
	await link.evaluate((element) => {
		element.scrollIntoView({ block: 'center' });
	});
	const before = await position();
	await link.click();
	await page.getByRole('link', { name: 'All packages' }).click();
	await expect(page).toHaveURL('/#jobs');
	await expect(page.getByRole('heading', { name: 'What do you need to do?' })).toBeInViewport();
	await expect(page.locator('#jobs h2.category')).toHaveCount(catalog.categories.length);
	await page.goBack();
	await page.goBack();
	await expect(page).toHaveURL('/?category=dataframes');
	await expect(link).toBeInViewport();
	expect(await position()).toBeCloseTo(before, -1);
});

for (const width of [1280, 375]) {
	test(`every page leads to the search and the main sections at ${width} px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		const search = page.getByLabel('Search jobs and packages');
		for (const path of ['/jobs/check-types/', '/packages/polars/', '/categories/testing/', '/']) {
			await page.goto(path);
			await page.getByRole('banner').getByRole('link', { name: 'Search' }).click();
			await expect(search).toBeFocused();
			await expect(search).toBeInViewport({ ratio: 1 });
		}
		await page.goto('/packages/polars/');
		// The shortcut works once the page's scripts have loaded.
		await expect(async () => {
			if (new URL(page.url()).pathname !== '/') await page.keyboard.press('/');
			await expect(search).toBeFocused({ timeout: 1000 });
		}).toPass();
		await page.keyboard.type('a/b');
		await expect(search).toHaveValue('a/b');
		const sections = page.getByRole('navigation', { name: 'Main' });
		// The homepage introduces the sections itself.
		await expect(sections).toHaveCount(0);
		await page.goto('/packages/polars/');
		await sections.getByRole('link', { name: 'Starter stacks' }).click();
		await expect(page).toHaveURL('/stacks/');
		await sections.getByRole('link', { name: 'New to Python?' }).click();
		await expect(page).toHaveURL('/start/');
	});
}

test('the header hides on the way down and returns on the way up or with Tab', async ({ page }) => {
	const header = page.getByRole('banner');
	for (const [path, width] of [
		['/', 1280],
		['/packages/polars/', 1280],
		['/packages/polars/', 375]
	] as const) {
		await page.setViewportSize({ width, height: 600 });
		await page.goto(path);
		await expect(header).toBeInViewport({ ratio: 1 });
		await expect(async () => {
			await page.mouse.wheel(0, 200);
			await expect(header).not.toBeInViewport({ timeout: 500 });
		}).toPass();
		await page.mouse.wheel(0, -60);
		await expect(header).toBeInViewport({ ratio: 1 });
		await page.mouse.wheel(0, 200);
		await expect(header).not.toBeInViewport();
		await header.getByRole('button', { name: 'Dark mode' }).focus();
		await page.keyboard.press('Shift+Tab');
		await expect(header).toBeInViewport({ ratio: 1 });
	}
});

test('the page scrolls with the mouse over the categories', async ({ page }) => {
	await page.goto('/');
	await page.locator('#jobs h3').nth(20).scrollIntoViewIfNeeded();
	const before = await page.evaluate(() => scrollY);
	await page.getByRole('navigation', { name: 'Categories' }).hover();
	await page.mouse.wheel(0, -100);
	await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(before);
	await expect(page.getByRole('banner')).toBeInViewport({ ratio: 1 });
});

test('a phone has one bar at the top of the homepage, not two', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 667 });
	await page.goto('/');
	await page.locator('#jobs h3').nth(5).scrollIntoViewIfNeeded();
	await page.mouse.wheel(0, 300);
	await page.mouse.wheel(0, -100);
	await expect(page.getByLabel('Search jobs and packages')).toBeInViewport({ ratio: 1 });
	await expect(page.getByRole('banner')).not.toBeInViewport();
});

test('the numbers of all picks line up', async ({ page }) => {
	for (const width of [1280, 1920]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/');
		for (const label of ['Version', 'Released', 'Stars', 'Built with']) {
			const lefts = await page
				.locator('#jobs dt', { hasText: label })
				.evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().left)));
			expect(lefts.length).toBeGreaterThan(5);
			expect(new Set(lefts).size).toBe(1);
		}
		const overlaps = await page
			.locator('#jobs dd')
			.evaluateAll((items) => items.filter((item) => item.scrollWidth > item.clientWidth).length);
		expect(overlaps).toBe(0);
	}
});

test('a category page links the other categories', async ({ page }) => {
	await page.goto('/categories/testing/');
	const others = page.getByRole('navigation', { name: 'Other categories' });
	await others.getByText('Other categories').click();
	await expect(others.getByRole('link')).toHaveCount(catalog.categories.length - 1);
	await others.getByRole('link', { name: 'Logging' }).click();
	await expect(page).toHaveURL('/categories/logging/');
});

test('a phone keeps the search and the categories in view', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 667 });
	await page.goto('/');
	await page.locator('#jobs h3').nth(20).scrollIntoViewIfNeeded();
	const search = page.getByLabel('Search jobs and packages');
	const button = page.getByRole('button', { name: /^Category:/ });
	await expect(search).toBeInViewport({ ratio: 1 });
	await expect(button).toBeInViewport({ ratio: 1 });
	await search.click();
	await page.keyboard.type('c');
	await expect(page.locator('#jobs h3').first()).toBeInViewport({ ratio: 1 });
	const position = await page.evaluate(() => scrollY);
	await page.keyboard.type('hart');
	expect(await page.evaluate(() => scrollY)).toBe(position);

	// A link that takes the focus is not hidden behind the filters.
	await search.fill('');
	await page.locator('#jobs h3 a').nth(10).focus();
	await page.keyboard.press('Shift+Tab');
	const bar = await page.locator('.filters').boundingBox();
	const focused = await page.locator(':focus').boundingBox();
	expect(focused?.y).toBeGreaterThanOrEqual((bar?.y ?? 0) + (bar?.height ?? 0));
});

test('a package page on a phone has its code before its uses', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/packages/polars/');
	const top = (locator: Locator): Promise<number> =>
		locator.evaluate((element) => element.getBoundingClientRect().top);
	const run = page.getByRole('button', { name: 'Run', exact: true });
	const uses = page.getByRole('heading', { name: 'Good for' });
	expect(await top(page.getByLabel('Command', { exact: true }))).toBeLessThan(await top(run));
	expect(await top(run)).toBeLessThan(await top(uses));
	const runComesFirst = await uses.evaluate((heading) => {
		const button = document.querySelector('.controls button');
		return Boolean(
			button && button.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING
		);
	});
	expect(runComesFirst).toBe(true);
});

test('two picks each say when to choose them', async ({ page }) => {
	for (const path of ['/jobs/check-types/', '/categories/project-tooling/']) {
		await page.goto(path);
		await expect(page.getByText('If you already use uv and Ruff.')).toBeVisible();
		await expect(
			page.getByText('If you want built-in support for Django and Pydantic.')
		).toBeVisible();
	}
});

test('the editor says how to leave it with the keyboard, and a reset can be undone', async ({
	page
}) => {
	await page.goto('/packages/polars/');
	await page.getByRole('button', { name: 'Edit' }).dblclick();
	const editor = page.getByRole('textbox');
	const hint = page.getByText('Press Esc, then Tab to leave the editor');
	await expect(editor).toBeFocused();
	await expect(hint).toBeVisible();
	await expect(editor).toHaveAccessibleDescription(/^Press Esc, then Tab to leave the editor/);
	await editor.fill('print("mine")');
	await page.keyboard.press('Escape');
	await page.keyboard.press('Tab');
	await expect(editor).not.toBeFocused();
	await expect(hint).toBeHidden();
	await page.getByRole('button', { name: 'Reset' }).click();
	await page.getByRole('button', { name: 'Undo reset' }).click();
	await expect(editor).toHaveText('print("mine")');
	await expect(editor).toBeFocused();
});

test('filters are kept in the address', async ({ page }) => {
	await page.goto('/?q=sql');
	await expect(page.getByLabel('Search jobs and packages')).toHaveValue('sql');
	await page.getByLabel('Search jobs and packages').fill('nothing matches this');
	await expect(page.getByText('No job matches these filters.')).toBeVisible();
	await page.getByRole('button', { name: 'Show all jobs' }).click();
	await expect(page).toHaveURL('/');
	const categories = page.getByRole('navigation', { name: 'Categories' });
	const link = categories.getByRole('link', { name: 'Dataframes and data' });
	await link.click();
	await expect(page).toHaveURL('/?category=dataframes');
	await expect(link).toHaveAttribute('aria-current', 'true');
	await expect(page.locator('#jobs h2.category')).toHaveText('Dataframes and data');
	await categories.getByRole('link', { name: 'All categories' }).click();
	await expect(page).toHaveURL('/');
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	for (const width of [1280, 375]) {
		test(`a category link opens the page of the category at ${width} px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await page.goto('/');
			if (width === 375) await page.getByRole('button', { name: /^Category:/ }).click();
			await page
				.getByRole('navigation', { name: 'Categories' })
				.getByRole('link', { name: 'Testing' })
				.click();
			await expect(page).toHaveURL('/categories/testing/');
		});
	}
});

for (const category of catalog.categories) {
	test(`the jobs in ${category.title} link to their own pages`, async ({ page, request }) => {
		await page.goto(`/categories/${category.id}/`);
		for (const job of category.jobs) {
			// Old links point at the section of the job.
			const link = page.locator(`#${job.id}`).getByRole('link', { name: job.title, exact: true });
			await expect(link).toHaveAttribute('href', new RegExp(`/jobs/${job.id}/?$`));
			expect((await request.get(`/jobs/${job.id}/`)).status()).toBe(200);
		}
	});
}

test('a job page compares its packages and leaves running to their pages', async ({ page }) => {
	await page.goto('/packages/pandas/');
	await page.getByRole('link', { name: 'Transform tables in Python code' }).click();
	await expect(page).toHaveURL(/\/jobs\/transform-tables-in-python\/$/);
	await expect(page).toHaveTitle(/^Transform tables in Python code: Polars \|/);
	await expect(page.locator('meta[name=description]')).toHaveAttribute(
		'content',
		/^Our pick is Polars\. .+ Compared with pandas and DuckDB\.$/
	);
	await expect(page.getByText(/^Reviewed \d+ \w+ \d{4}$/)).toBeVisible();
	await expect(page.getByText('Consider instead')).toHaveCount(2);
	await expect(page.getByRole('article')).toHaveCount(3);
	await expect(page.getByRole('button', { name: 'Run', exact: true })).toHaveCount(0);
	await page
		.getByRole('link', { name: 'Run or edit it in your browser on the pandas page' })
		.click();
	await expect(page).toHaveURL(/\/packages\/pandas\/$/);
});

test('each category shows how many of its jobs match', async ({ page }) => {
	await page.goto('/');
	const categories = page.getByRole('navigation', { name: 'Categories' });
	const jobs = catalog.categories.map((category) => category.jobs.length);
	const total = jobs.reduce((sum, count) => sum + count, 0);
	await expect(categories.getByRole('link').first()).toHaveAccessibleName(
		`All categories ${total} jobs`
	);
	await page.getByLabel('Search jobs and packages').fill('charts');
	const matches = await page.locator('#jobs h3').count();
	expect(matches).toBeLessThan(total);
	await expect(categories.getByRole('link').first()).toHaveAccessibleName(
		`All categories ${matches} jobs`
	);
	await expect(categories.getByRole('link', { name: 'Logging' })).toHaveAccessibleName(
		'Logging 0 jobs'
	);
});

for (const width of [1280, 1920]) {
	test(`a category picked far down a ${width} px page shows the start of its jobs`, async ({
		page
	}) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/');
		const categories = page.getByRole('navigation', { name: 'Categories' });
		await page.locator('#jobs h3').nth(20).scrollIntoViewIfNeeded();
		const link = categories.getByRole('link', { name: 'Testing' });
		await expect(link).toBeInViewport();
		const before = await link.boundingBox();
		await link.click();
		await expect(page.locator('#jobs h2.category')).toHaveText('Testing');
		await expect(page.locator('#jobs h2.category')).toBeInViewport({ ratio: 1 });
		await expect(page.getByLabel('Search jobs and packages')).toBeInViewport({ ratio: 1 });
		expect(await link.boundingBox()).toEqual(before);
		const position = await page.evaluate(() => scrollY);
		await page.getByLabel('Search jobs and packages').click();
		await page.keyboard.type('t');
		expect(await page.evaluate(() => scrollY)).toBe(position);
	});
}

test('a big screen puts the categories in the margin', async ({ page }) => {
	const measure = (selector: string): Promise<{ left: number; right: number }> =>
		page
			.locator(selector)
			.first()
			.evaluate((element) => {
				const { left, right } = element.getBoundingClientRect();
				return { left, right };
			});
	for (const width of [1904, 1920, 2560]) {
		await page.setViewportSize({ width, height: 1000 });
		await page.goto('/');
		const heading = await measure('#jobs-title');
		const rows = await measure('#jobs .jobs');
		const list = await measure('#category-picker');
		expect(rows.left).toBeCloseTo(heading.left, 0);
		expect((await measure('#jobs form')).left).toBeCloseTo(heading.left, 0);
		// The rows are centred, so they have the full width of the content.
		expect(rows.right).toBeCloseTo(width - rows.left, 0);
		expect(list.left).toBeGreaterThanOrEqual(24);
		expect(list.right).toBeLessThan(rows.left);
		expect(
			await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth
			)
		).toBe(0);
	}
});

test('a phone shows the categories behind one button', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.goto('/');
	const button = page.getByRole('button', { name: /^Category:/ });
	const categories = page.getByRole('navigation', { name: 'Categories' });
	await expect(button).toHaveAccessibleName('Category: All categories');
	await expect(categories).toBeHidden();
	await button.focus();
	const box = await button.boundingBox();

	await page.keyboard.press('Enter');
	await expect(categories).toBeVisible();
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
	await page.keyboard.press('Escape');
	await expect(categories).toBeHidden();
	await expect(button).toBeFocused();

	await page.keyboard.press('Enter');
	await page.keyboard.press('Tab');
	await expect(categories.getByRole('link').first()).toBeFocused();
	await categories.getByRole('link', { name: 'Science and machine learning' }).click();
	await expect(categories).toBeHidden();
	await expect(page).toHaveURL('/?category=science');
	await expect(button).toHaveAccessibleName('Category: Science and machine learning');
	await expect(button).toBeFocused();
	expect(await button.boundingBox()).toEqual(box);
	await expect(page.locator('#jobs h2.category')).toBeInViewport();
});

for (const [device, height] of [
	['desktop', 800],
	['phone', 667]
] as const) {
	test(`a shared filter opens at the results on a ${device}`, async ({ page }) => {
		await page.setViewportSize({ width: device === 'phone' ? 375 : 1280, height });
		for (const path of ['/?q=charts', '/?category=logging']) {
			await page.goto(path);
			await expect(page.locator('#jobs h3').first()).toBeInViewport();
			await expect(page.getByLabel('Search jobs and packages')).toBeInViewport();
			const position = await page.evaluate(() => scrollY);
			await page.keyboard.press('Tab');
			await expect(page.getByLabel('Search jobs and packages')).toBeFocused();
			await page.keyboard.type('x');
			expect(await page.evaluate(() => scrollY)).toBe(position);
		}
	});
}

for (const path of ['/', '/?category=unknown', '/?q=charts#code=damaged']) {
	test(`${path} opens at the top`, async ({ page }) => {
		await page.goto(path);
		await expect(page.getByRole('button', { name: 'Run', exact: true })).toBeEnabled();
		expect(await page.evaluate(() => scrollY)).toBe(0);
	});
}

test('the scroll position survives a reload and a visit to a package', async ({ page }) => {
	const position = (): Promise<number> => page.evaluate(() => scrollY);
	await page.goto('/?category=dataframes');
	const link = page.locator('#jobs .pick a').nth(2);
	await expect.poll(position).toBeGreaterThan(0);
	await link.evaluate((element) => {
		element.scrollIntoView({ block: 'center' });
	});
	const before = await position();

	await link.click();
	await expect(page).toHaveURL(/packages/);
	await page.goBack();
	await expect(link).toBeInViewport();
	expect(await position()).toBeCloseTo(before, -1);

	await page.reload();
	await expect(page.locator('#jobs h2.category')).toHaveCount(1);
	expect(await position()).toBeCloseTo(before, -1);

	await page.evaluate(() => {
		scrollTo(0, 0);
	});
	await page.reload();
	await expect(page.locator('#jobs h2.category')).toHaveCount(1);
	expect(await position()).toBe(0);
});

test('the filters stay in place when the list gets shorter', async ({ page }) => {
	await page.goto('/');
	const categories = page.getByRole('navigation', { name: 'Categories' });
	const link = categories.getByRole('link', { name: 'Logging' });
	await categories.evaluate((element) => {
		element.scrollIntoView();
	});
	const before = await link.boundingBox();
	await link.click();
	await expect(page.locator('#jobs h2.category')).toHaveCount(1);
	expect(await link.boundingBox()).toEqual(before);
	const search = page.getByLabel('Search jobs and packages');
	await search.focus();
	const box = await search.boundingBox();
	await search.pressSequentially('nothing matches');
	await expect(page.getByText('No job matches these filters.')).toBeVisible();
	expect(await search.boundingBox()).toEqual(box);
});

test('a search lists the best match first and compares a known package with the pick', async ({
	page
}) => {
	await page.goto('/?q=chart');
	await expect(page.locator('#jobs h3').first()).toHaveText('Draw charts for print');
	await page.getByLabel('Search jobs and packages').fill('requests');
	const comparison = page.getByRole('article');
	await expect(comparison.getByRole('heading', { name: 'Stay with Requests' })).toBeVisible();
	await comparison.getByRole('link', { name: 'HTTPX2' }).click();
	await expect(page).toHaveURL('/packages/httpx2/');
});

test('an empty search offers other categories and a way to request a job', async ({ page }) => {
	await page.goto('/?q=postgres&category=testing');
	await expect(page.getByRole('link', { name: 'Request it on GitHub' })).toHaveAttribute(
		'href',
		/issues\/new\?title=Missing%20job%3A%20postgres$/
	);
	await page.getByRole('button', { name: 'Search all categories' }).click();
	await expect(page).toHaveURL('/?q=postgres');
	await expect(page.getByRole('heading', { name: 'Talk to a SQL database' })).toBeVisible();
});

test('the footer reaches the bottom of a tall screen', async ({ page }) => {
	await page.setViewportSize({ width: 1600, height: 2000 });
	await page.goto('/packages/uv/');
	const box = await page.getByRole('contentinfo').boundingBox();
	expect((box?.y ?? 0) + (box?.height ?? 0)).toBeCloseTo(2000, 0);
});

test('an edited snippet runs the new code, and a reset restores the original', async ({ page }) => {
	const output = page.getByLabel('Output');
	const original = await page
		.goto('/packages/pytest/')
		.then(() => page.locator('.code').innerText());
	await page.getByRole('button', { name: 'Edit' }).click();
	const editor = page.getByRole('textbox');
	await expect(page.locator('.cm-docstring').first()).toBeVisible();

	await editor.fill(original.replace('"hello-world"', '"broken"'));
	await page.getByRole('button', { name: 'Run' }).click();
	await expect(output).toContainText('TESTS_FAILED', { timeout: 60_000 });

	await editor.fill(original);
	await page.getByRole('button', { name: 'Run' }).click();
	await expect(output).toContainText('Result: OK');

	await page.getByRole('button', { name: 'Reset' }).click();
	await expect(page.getByText('Expected output')).toBeVisible();
	await page.getByRole('button', { name: 'Run' }).click();
	await expect(page.getByText('Ran in your browser')).toBeVisible({
		timeout: 60_000
	});
	await expect(output).toContainText('Result: OK');
});

test('Edit is as quiet in light mode as in dark mode', async ({ page }) => {
	const read = (name: string): Promise<string> =>
		page
			.getByRole('button', { name })
			.evaluate((button) => getComputedStyle(button).backgroundColor);
	await page.emulateMedia({ colorScheme: 'dark' });
	await page.goto('/packages/polars/');
	const dark = await read('Edit');
	await page.emulateMedia({ colorScheme: 'light' });
	expect(await read('Edit')).toBe(dark);
	expect(await read('Run')).not.toBe(dark);
});

test('a failed run names the error where the reader can see it', async ({ page }) => {
	await page.setViewportSize({ width: 1512, height: 849 });
	await page.goto('/packages/polars/');
	await page.getByRole('button', { name: 'Edit' }).click();
	const editor = page.getByRole('textbox');
	await expect(editor).toContainText('import polars as pl');
	const lines = await editor.locator('.cm-line').allInnerTexts();
	await editor.fill(lines.join('\n').replace('polars as pl', 'polars as plx'));
	await editor.press('ControlOrMeta+Enter');
	const status = page.getByRole('status').filter({ hasText: 'The code stopped with an error.' });
	await expect(status).toBeVisible({ timeout: 60_000 });
	await expect(status.getByText("NameError: name 'pl' is not defined")).toBeInViewport({
		ratio: 1
	});
});

test('an error shows the reader where it happened, and fits a phone', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 800 });
	await page.goto('/packages/polars/');
	await page.getByRole('button', { name: 'Edit' }).click();
	const editor = page.getByRole('textbox');
	const error = page.getByLabel('Error');

	await editor.fill(
		'import polars as pl\nprint("before")\ntry:\n    1 / 0\nexcept ZeroDivisionError:\n' +
			'    pl.DataFrame({"a": [1]}).filter(pl.col("nope") > 1)'
	);
	await page.getByRole('button', { name: 'Run' }).click();
	await expect(error).toContainText('ColumnNotFoundError', { timeout: 60_000 });
	await expect(error).toContainText('File "snippet.py", line 4, in <module>');
	await expect(error).toContainText('File "snippet.py", line 6, in <module>');
	await expect(error).not.toContainText('_pyodide');
	await expect(page.getByLabel('Output')).toHaveText('before\n');
	const overflow = await error.evaluate((element) => element.scrollWidth - element.clientWidth);
	expect(overflow).toBe(0);
	// axe does not see that the editor inside its scroller takes the focus, so check that by keyboard.
	await page.getByRole('button', { name: 'Run' }).focus();
	await page.keyboard.press('Shift+Tab');
	await expect(editor).toBeFocused();
	const axe = new AxeBuilder({ page }).disableRules('scrollable-region-focusable');
	expect((await axe.analyze()).violations).toEqual([]);

	await editor.fill('x = = 1');
	await editor.press('ControlOrMeta+Enter');
	await expect(error).toHaveText(
		'  File "snippet.py", line 1\n    x = = 1\n        ^\nSyntaxError: invalid syntax'
	);
});

for (const path of ['/', '/packages/polars/']) {
	test(`edits on ${path} survive a reload and can be shared, but never run alone`, async ({
		page,
		context
	}) => {
		await context.grantPermissions(['clipboard-read', 'clipboard-write']);
		const workers: string[] = [];
		page.on('worker', (worker) => workers.push(worker.url()));
		await page.goto(path);
		await page.getByRole('button', { name: 'Edit' }).click();
		await page.getByRole('textbox').fill('print("shared")');
		await expect(page).toHaveURL(/#code=/);
		await page.reload();
		await expect(page.getByRole('textbox')).toHaveText('print("shared")');

		await page.getByRole('button', { name: 'Share' }).click();
		await expect(page.getByText('Link to your code copied')).toBeVisible();
		const link = await page.evaluate(() => navigator.clipboard.readText());
		await page.goto('/packages/uv/');
		await page.goto(link);
		await expect(page).toHaveURL(/\/packages\/polars\/#code=/);
		await expect(page.getByRole('textbox')).toHaveText('print("shared")');
		await expect(page.getByText('This code came with the link.')).toBeVisible();
		await expect(page.getByText('Expected output of the original code')).toBeVisible();
		expect(workers).toEqual([]);

		await page.getByRole('button', { name: 'Reset' }).click();
		await expect(page).toHaveURL(/\/packages\/polars\/$/);
	});
}

test('files written by a snippet can be downloaded', async ({ page }) => {
	await page.goto('/packages/xlsxwriter/');
	await page.getByRole('button', { name: 'Run' }).click();
	const link = page.getByRole('link', { name: 'Download readings.xlsx' });
	const download = page.waitForEvent('download');
	await link.click({ timeout: 60_000 });
	expect((await download).suggestedFilename()).toBe('readings.xlsx');
});

for (const [id, selector] of [
	['altair', 'canvas, svg.marks'],
	['plotly', '.gl-container canvas']
] as const) {
	test(`the ${id} chart is interactive after a run`, async ({ page }) => {
		await page.goto(`/packages/${id}/`);
		await page.getByRole('button', { name: 'Run' }).click();
		const chart = page.frameLocator('iframe').locator(selector).first();
		await expect(chart).toBeVisible({ timeout: 60_000 });
	});
}

for (const [device, options] of [
	['desktop', { viewport: { width: 1280, height: 900 } }],
	['phone', { viewport: { width: 375, height: 800 }, hasTouch: true, isMobile: true }]
] as const) {
	test(`the buttons on a ${device} stay in place while editing and running`, async ({
		browser,
		baseURL
	}) => {
		const page = await browser.newPage({ ...options, ...(baseURL ? { baseURL } : {}) });
		await page.goto('/packages/polars/');
		await page.evaluate(() => document.fonts.ready);
		const panel = page.getByRole('region', { name: 'Polars snippet' });
		const measure = async (): Promise<number[][]> => {
			// Buttons rise by a pixel under the pointer, which is not what this test is about.
			await page.mouse.move(0, 0);
			return panel.evaluate(async (element) => {
				// The cursor of the editor blinks forever, so only wait for transitions.
				const moving = element
					.getAnimations({ subtree: true })
					.filter((item) => item instanceof CSSTransition);
				await Promise.all(moving.map((item) => item.finished));
				const origin = element.getBoundingClientRect();
				const selector = '.controls button.key, .controls .marimo, .faces > :not(.off)';
				return [...element.querySelectorAll(selector)].map((item) => {
					const { x, y, width, height } = item.getBoundingClientRect();
					const top = y - origin.y;
					// Labels differ in width and are centered, so only their line has to stay the same.
					return (item.matches('.faces > *') ? [top] : [x - origin.x, top, width, height]).map(
						Math.round
					);
				});
			});
		};
		const idle = await measure();
		expect(idle).toHaveLength(5);

		await panel.getByRole('button', { name: 'Edit' }).click();
		await expect(panel.getByRole('textbox')).toBeVisible();
		expect(await measure()).toEqual(idle);
		await panel.getByRole('button', { name: 'Run' }).click();
		await expect(panel.getByRole('button', { name: 'Stop' })).toBeVisible();
		expect(await measure()).toEqual(idle);
		await panel.getByRole('button', { name: 'Stop' }).click();
		await expect(page.getByText('Stopped.')).toBeVisible();
		expect(await measure()).toEqual(idle);
		await page.close();
	});
}

test('the shortcut runs the code before it is edited, but not from the search', async ({
	page
}) => {
	await page.goto('/');
	await page.getByLabel('Search jobs and packages').press('ControlOrMeta+Enter');
	await expect(page.getByText('Expected output')).toBeVisible();
	await page.getByRole('heading', { level: 1 }).click();
	await page.keyboard.press('ControlOrMeta+Enter');
	await expect(page.getByText('Ran in your browser')).toBeVisible({ timeout: 60_000 });
});

test('a running snippet can be stopped', async ({ page }) => {
	await page.goto('/packages/polars/');
	await page.getByRole('button', { name: 'Edit' }).click();
	await page.getByRole('textbox').fill('while True: pass');
	await page.getByRole('button', { name: 'Run' }).click();
	await page.getByRole('button', { name: 'Stop' }).click();
	await expect(page.getByText('Stopped.')).toBeVisible();
});

for (const item of browserPackages) {
	test(`the ${item.name} snippet runs in the browser`, async ({ page }) => {
		await page.goto(`/packages/${item.id}/`);
		const promises = await page.getByText(/^Run uses /).allInnerTexts();
		await page.getByRole('button', { name: 'Run' }).click();
		await expect(page.getByText('Ran in your browser')).toBeVisible({
			timeout: 50_000
		});
		for (const promise of promises) {
			await expect(page.getByText(promise.replace('uses', 'used'))).toBeVisible();
		}
		expect((await page.getByLabel('Output').innerText()).trimEnd()).toBe(item.snippet.output);
	});
}
