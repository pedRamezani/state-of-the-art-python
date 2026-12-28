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
reviewed = 2026-12-27

[[jobs.alternatives]]
package = "polars"
when = "If this situation applies to you."
```

`id` is also the address of the job's own page, `/jobs/<id>/`. It has to be unique across all categories, and a later change breaks links to the page.

If there is no clear winner, list two picks and say when to choose each. Use `reason` for how they differ:

```toml
picks = [
    { package = "ty", when = "If you already use uv and Ruff." },
    { package = "pyrefly", when = "If you want built-in support for Django and Pydantic." },
]
```

`reviewed` is the day somebody last checked that the picks, the reason and the alternatives still hold. The pages of the job and its packages show it. Set it to today when you add a job or have checked it again, even if nothing changed, but not for a mere rewording. `make content-check` lists the jobs whose review is more than a year old, without failing.

The search looks at titles, package names, summaries and reasons. If readers would use another word, add it above the alternatives. Keywords are not shown:

```toml
keywords = ["venv", "virtualenv"]
```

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
| `built_with = ["Rust"]` | Languages besides Python that do the heavy lifting. |
| `stdlib = true` | Modules that ship with Python. Leave out `pypi` and `github`. |

Leave out `pypi` if the package is not published there, and its version comes from GitHub releases. Leave out `github` if the package is developed elsewhere, so that a mirror's stars are not shown.

The website shows `uv add <pypi>` and `pip install <pypi>`. Add an `[install]` table if that is not enough:

```toml
[install]
kind = "dev"                    # or "tool" for programs used across projects
requirement = "'scrapling[fetchers]'"
then = "scrapling install"      # a command to run afterwards
script = "curl ... | sh"        # for packages with their own installer
script_windows = "irm ... | iex" # if Windows needs another command
note = "On macOS, ..."          # what else one system needs, such as a system library
```

### Licenses

The license comes from PyPI, or from GitHub for packages that are not on PyPI. It is only taken over if the project names one exactly: "BSD" could mean several licenses. `make refresh` lists the packages without a clear one. Look those up in the package's own license file and add a `[license]` table:

```toml
[license]
name = "BSD-2-Clause"           # replaces what PyPI says; an SPDX identifier if there is one
note = "The model weights ..."  # terms that the name does not cover
url = "https://github.com/..."  # where you read it
```

`url` is required, with a `name`, a `note` or both. Use a `note` for separate terms, such as those of model weights or of a hosted service.

## Well-known packages that are not in the catalog

Some readers search for the package they already use. If it is not a pick or an alternative, describe it in `content/known/<package>.toml`, and the search answers with your comparison and the closest job:

```toml
name = "Requests"
job = "call-an-api"
pick = "httpx2"
switch = "If this makes the pick the better choice."
stay = "If this makes staying the better choice."
```

`pick` has to be one of the job's picks. These keys are optional:

| Key | Use it for |
| --- | --- |
| `aliases = ["bs4"]` | Other names people search for. |
| `note = "..."` | Anything else worth knowing. Say so here if no job really fits. |

## Starter stacks

A stack lists the packages that nearly every project of one kind needs. Describe it in `content/stacks/<stack>.toml`. The file name is its id, and part of its address on the website.

```toml
title = "Web API"
description = "One sentence about what the reader ends up with."
order = 10

[[packages]]
package = "fastapi"
purpose = "What it is for in this kind of project."
```

- Use the picks of the jobs, and leave out what only some of these projects need. `make content-check` fails if a package is not in the catalog, or if uv does not install it.
- Do not write the commands. They come from each package's `[install]` table, with one command for each `kind`.
- Run the finished commands in a new project before you publish them.

## Snippets

Put the code in `content/snippets/<package>.py` and its expected output in `<package>.out`. Install the package for testing with `uv add --group snippets <package>`.

Browser snippets are tested twice: against the latest release, and against the version Pyodide ships, which is often older. Keep lines within 64 characters so they fit on the website, and keep the output free of anything that differs between them, such as table borders.

If a package cannot run in the browser, use `kind = "recorded"` with a `reason`, and paste the real output into the `.out` file. If you could not run it at all, for example because it needs an API key, use `kind = "example"` with a `reason` and no `.out` file. The site then says that it was not run. For shell commands, also set `language = "shell"` under `[snippet]` and name the file `<package>.sh`.

Files that a snippet writes to its working directory appear below its output. PNG, SVG and HTML files are shown, and every file can be downloaded. To show a chart before the snippet runs, or for a recorded snippet, save the image next to the snippet and describe it:

```toml
[snippet.figure]
file = "altair.svg"
alt = "What the chart shows."
```
