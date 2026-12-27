# Adding content

Every change is checked with `make content-check`.

## Jobs, not categories

A pick belongs to a **job**: something a reader wants to do, such as "Query local files with SQL". Packages with different goals, such as Polars and DuckDB, can each win their own job.

Jobs live in `content/categories/<category>.toml`:

```toml
[[jobs]]
id = "query-files-with-sql"
title = "Query local files with SQL"
picks = ["duckdb"]
reason = "Why it wins."

[[jobs.alternatives]]
package = "polars"
when = "If this situation applies to you."
```

If there is no clear winner, list two picks and use `reason` for the question that decides between them.

## Packages

Describe the package in `content/packages/<package>.toml`. The file name is its id.

```toml
name = "DuckDB"
summary = "An analytical SQL database that runs inside your Python process."
pypi = "duckdb"
github = "duckdb/duckdb"
docs = "https://duckdb.org/docs/stable/clients/python/overview"

[snippet.runtime]
kind = "browser"
requirements = ["duckdb"]
```

These keys are optional:

| Key | Use it for |
| --- | --- |
| `works_with = ["ibis"]` | Packages it combines well with. List each pair once; both pages show it. |
| `rust = true` | Packages whose core is written in Rust. |
| `stdlib = true` | Modules that ship with Python. Leave out `pypi` and `github`. |

Leave out `pypi` if the package is not published there, and its version comes from GitHub releases. Leave out `github` if the package is developed elsewhere, so that a mirror's stars are not shown.

## Snippets

Put the code in `content/snippets/<package>.py` and its expected output in `<package>.out`. Install the package for testing with `uv add --group snippets <package>`.

Browser snippets are tested twice: against the latest release, and against the version Pyodide ships, which is often older. Keep lines within 64 characters so they fit on the website, and keep the output free of anything that differs between them, such as table borders.

If a package cannot run in the browser, use `kind = "recorded"` with a `reason`, and paste the real output into the `.out` file. If you could not run it at all, for example because it needs an API key, use `kind = "example"` with a `reason` and no `.out` file. The site then says that it was not run. For shell commands, also set `language = "shell"` under `[snippet]` and name the file `<package>.sh`.
