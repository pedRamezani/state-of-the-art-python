import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import catalog from '../src/lib/data/catalog.json' with { type: 'json' };

const browserPackages = catalog.packages.filter((item) => item.snippet.runtime.kind === 'browser');

for (const path of [
	'/',
	'/packages/polars/',
	'/packages/uv/',
	'/packages/celery/',
	'/packages/logging/',
	'/categories/dataframes/'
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

test('filters are kept in the address', async ({ page }) => {
	await page.goto('/?q=sql');
	await expect(page.getByLabel('Search jobs and packages')).toHaveValue('sql');
	await page.getByLabel('Search jobs and packages').fill('nothing matches this');
	await expect(page.getByText('No job matches these filters.')).toBeVisible();
	await page.getByRole('button', { name: 'Show all jobs' }).click();
	await expect(page).toHaveURL('/');
	await page.getByLabel('Category').selectOption('dataframes');
	await expect(page).toHaveURL('/?category=dataframes');
});

test('a running snippet can be stopped', async ({ page }) => {
	await page.goto('/packages/polars/');
	await page.getByRole('button', { name: 'Edit' }).click();
	await page.getByRole('textbox').fill('while True: pass');
	await page.getByRole('button', { name: 'Run' }).click();
	await page.getByRole('button', { name: 'Stop' }).click();
	await expect(page.getByRole('status')).toHaveText('Stopped.');
});

for (const item of browserPackages) {
	test(`the ${item.name} snippet runs in the browser`, async ({ page }) => {
		await page.goto(`/packages/${item.id}/`);
		await page.getByRole('button', { name: 'Run' }).click();
		await expect(page.getByRole('status')).toContainText('Ran in your browser', {
			timeout: 50_000
		});
		expect((await page.getByLabel('Output').innerText()).trimEnd()).toBe(item.snippet.output);
	});
}
