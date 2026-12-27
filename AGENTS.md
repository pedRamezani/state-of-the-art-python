# State of the Art Python

A static website that names one recommended Python package per job, says why, and runs the example code in the browser.

Python uses `uv`, and the website in `web/` uses npm. Run the `make` targets from the repository root; `make help` lists them.

| After changing | Run |
| --- | --- |
| Python in `src/` or `tests/` | `make check test` |
| `content/` | `make content-check` |
| `web/` | `make web-check` |
| `docs/` or `zensical.toml` | `make docs-test` |

Read the file that matches the task:

- [Architecture](docs/index.md): how content, the Python tool and the website fit together
- [Python](docs/agents/python.md): `src/` and `tests/`
- [Website](docs/agents/website.md): Svelte, TypeScript and the code runner in `web/`
- [Design](docs/agents/design.md): anything visible on the website
- [Content](docs/agents/content.md): picks, packages and snippets
- [Testing](docs/agents/testing.md): what each check covers, and browser tests
- [Git and release](docs/agents/git-and-release.md): commits, CI and going live
