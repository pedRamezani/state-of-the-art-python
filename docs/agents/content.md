# Content

[Adding content](../content.md) explains the format of jobs, packages and snippets. Read it before editing `content/`.

These rules keep the site trustworthy:

- Check versions, features and links against the package's own docs, PyPI or repository. Do not write them from memory.
- Paste snippet output from a real run. If the code could not be run, use `kind = "example"` and say why in `reason`.
- Start every `when`, of an alternative or of one of two picks, with "If", and describe a situation in which the reader should choose that package.
- Never state a license from memory or from a badge. Read the license file, and link it in `[license]`.
- `reviewed` is a claim to readers. Only move the date after checking the job, and ask the maintainer to confirm it.
- Do not edit `data/metadata.json` by hand. `make refresh` fetches the numbers, and a `GITHUB_TOKEN` raises GitHub's rate limit.
- A new or changed browser snippet also has to pass in Pyodide, so run its browser test as described in [Testing](testing.md).
