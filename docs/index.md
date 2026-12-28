# State of the Art Python

A website that names one recommended Python package per job, says why, and lets readers run the code in their browser.

## How it fits together

| Part | Where | What it does |
| --- | --- | --- |
| Content | `content/` | Hand-written picks, packages, snippets and starter stacks |
| Python tool | `src/sota_python/` | Validates content, fetches PyPI and GitHub numbers, exports the catalog |
| Numbers | `data/metadata.json` | The last good release dates, star counts, licenses and archived projects |
| Website | `web/` | Static SvelteKit site that reads the exported catalog, with a page for each category, job and package |

The website's TypeScript types are generated from the Python models, so the two cannot drift apart.

## Run it locally

You need [uv](https://docs.astral.sh/uv/) and Node.js 22.17 or newer.

```bash
make install
make web-install
make web
```

Run `make help` to list every command.

## Browser tests

`make web-e2e` runs every browser snippet for real. It uses Playwright's Chromium. To use an installed Chromium-based browser instead, set `BROWSER_PATH` to its executable.

## Updates

A daily workflow runs `sota refresh`, commits the new numbers and redeploys. If a request fails, that package keeps its last known numbers.
