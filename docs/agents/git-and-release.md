# Git and release

- CI (`.github/workflows/main.yml`) runs the checks on every push to `main` and on every pull request, with Python 3.11 to 3.15.
- `.github/workflows/deploy.yml` stays off until the Actions variable `PUBLISH_SITE` is `true`. After that, every push to `main` goes live, and a daily run commits new numbers to `data/metadata.json`.
- Making the repository public, enabling Pages and setting `PUBLISH_SITE` are the maintainer's decisions. Ask first.
- The website is served from `/state-of-the-art-python/`, and the docs from `/docs/` below it. The build reads that path from `BASE_PATH`.
- Cloudflare builds a preview of the website for every branch except `main` and posts the link on the pull request. `web/wrangler.jsonc` configures it, and the build commands are in [Architecture](../index.md#pull-request-previews). Test locally and push once, because previews build one at a time.
