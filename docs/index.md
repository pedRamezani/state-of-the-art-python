# State of the Art Python

A website that names one recommended Python package per job, says why, and lets readers run the code in their browser.

## How it fits together

| Part | Where | What it does |
| --- | --- | --- |
| Content | `content/` | Hand-written picks, packages and snippets |
| Python tool | `src/sota_python/` | Validates content, fetches PyPI and GitHub numbers, exports the catalog |
| Numbers | `data/metadata.json` | The last good release dates and star counts |
| Website | `web/` | Static SvelteKit site that reads the exported catalog |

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

## Pull request previews

Cloudflare builds the website for every branch except `main` and posts the link on the pull request. `web/wrangler.jsonc` holds the configuration. Previews don't include these docs.

To set it up, import the repository under **Workers & Pages** in the Cloudflare dashboard, turn on preview builds, and use these settings:

| Setting | Value |
| --- | --- |
| Worker name | `state-of-the-art-python` |
| Production branch | `main` |
| Root directory | `web` |
| Build command | `npm run data && npm run build` |
| Deploy command | `npx wrangler deploy` |
| Preview command | `npx wrangler preview` |

Preview links are public unless you turn on Cloudflare Access for them. `main` gets no public Cloudflare address, because `workers_dev` is `false`.
