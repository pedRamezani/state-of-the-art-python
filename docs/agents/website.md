# Website

SvelteKit 3 with Svelte 5 runes, built as a static site.

## Conventions

- SvelteKit is configured in `web/vite.config.ts`. There is no `svelte.config.js`.
- Import from `#lib/...` with the file extension, for example `#lib/format.ts`.
- Build internal links with `resolve()` from `$app/paths`, because the site is served from a subpath. Give external links `rel="external"`.
- On narrow screens, the homepage's search and categories stick to the top, so that page sets `scroll-padding-top` to 0. Typing in a box that sticks inside the scroll padding would scroll the page.
- The header sticks, hides while the reader scrolls down, and returns when they scroll up or tab into it. On narrow screens the homepage's header does not stick, so that there is only one bar.
- The slash key opens the search from every page (`web/src/lib/search-field.ts`), except while the reader types.
- Exported or not, every function, class, interface and type alias needs a JSDoc comment. ESLint enforces this.
- Import icons from `~icons/lucide/...`, and logos from `~icons/simple-icons/...` or, for PyPI, `~icons/file-icons/pypi`, which is easier to read. They are built into the site, so no page asks Iconify for them.
- Never edit `web/src/lib/data/`. `npm run data` generates it from `content/` and the Python models, and Git ignores it.

## Code runner

- Snippets run in Pyodide inside a web worker (`web/src/lib/runner/`). `protocol.ts` defines the messages between the page and the worker.
- Every run starts in a clean workspace, and Reset restarts the interpreter. Keep it that way: modules left in memory once made an edited test keep failing after a reset.
- `explain.py` formats errors without Pyodide's own frames. The reader's frames and line numbers stay.
- The version note before a run comes from the lock file of the installed `pyodide` package (`web/src/lib/server/versions.ts`), so it changes with that package. A package that is not in the lock file comes from PyPI during the run, so its version is only shown afterwards.
- Edited code is kept in the address after `#code=`, which browsers do not send to a server. Never run code from a link before the reader presses Run.
- A failed run repeats the line that names the error above the output, and scrolls it into view only while the Run button is in view.
- Pyodide loads from a CDN and CodeMirror loads on demand. Keep both out of the initial page load.
- Reset must never lose the reader's code: it offers to undo itself, and ignores the second click of a double-click on Edit.
- The buttons below the code never move or change size. A button with two labels holds both, and hides one. Messages about a run go above the output instead of into that row. A browser test compares the positions.
- Ctrl+Enter or Command+Enter runs the code from anywhere on the page while the Run button is in view, except from links and form fields. `app.html` sets `data-apple` before the first paint, because the pages are built without knowing the reader's system. Use `isApple()` in code and `[data-apple]` in styles.
- `marimo.png` is the icon from <https://marimo.io/shield.svg>. Serve it from this site, so that visitors do not contact marimo before they follow the link.
- Code is highlighted at build time with Shiki, and by CodeMirror while the reader edits. Keep the two looking alike.
