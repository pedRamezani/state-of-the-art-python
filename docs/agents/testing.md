# Testing

| Command | What it covers |
| --- | --- |
| `make test` | Python unit tests; coverage must stay at 95% or higher |
| `make content-check` | Validates the content and runs browser snippets against the installed packages; other Python snippets only get a syntax check |
| `make web-check` | Formatting, types, linting and unit tests for the website |
| `make web-e2e` | Builds the site, then tests it in a browser and runs every browser snippet in Pyodide |

## Browser tests

- `make web-e2e` needs internet access, because Pyodide loads from a CDN. To use an installed Chromium-based browser, set `BROWSER_PATH` to its executable.
- Run one test with a filter, from `web/`: `npm run data && npm run test:e2e -- -g "the DuckDB snippet"`.
- Changes to the runner, `content/snippets/` or page layout need `make web-e2e`. Unit tests replace the worker with `fake-worker.ts`, so they cannot catch problems in Pyodide.
