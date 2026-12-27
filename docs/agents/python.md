# Python

- Support Python 3.11 and newer, although `.python-version` pins a later one for development.
- Type and document everything, tests included. Docstrings follow the Google convention.
- `httpx` and `pydantic` are the only runtime dependencies. Packages that snippets import go in the `snippets` dependency group.
- The models in `src/sota_python/models.py` define the website's data. After changing them, run `npm run data` in `web/` to regenerate its types.
- Ruff and ty skip some folders on purpose: `content/packages/ruff.toml` is a catalog entry, not a Ruff configuration.
