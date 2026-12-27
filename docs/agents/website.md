# Website

SvelteKit 3 with Svelte 5 runes, built as a static site.

## Conventions

- SvelteKit is configured in `web/vite.config.ts`. There is no `svelte.config.js`.
- Import from `#lib/...` with the file extension, for example `#lib/format.ts`.
- Build internal links with `resolve()` from `$app/paths`, because the site is served from a subpath. Give external links `rel="external"`.
- Exported or not, every function, class, interface and type alias needs a JSDoc comment. ESLint enforces this.
- Never edit `web/src/lib/data/`. `npm run data` generates it from `content/` and the Python models, and Git ignores it.

## Code runner

- Snippets run in Pyodide inside a web worker (`web/src/lib/runner/`). `protocol.ts` defines the messages between the page and the worker.
- Every run starts in a clean workspace, and Reset restarts the interpreter. Keep it that way: modules left in memory once made an edited test keep failing after a reset.
- Pyodide loads from a CDN and CodeMirror loads on demand. Keep both out of the initial page load.
- Code is highlighted at build time with Shiki, and by CodeMirror while the reader edits. Keep the two looking alike.
