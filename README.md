# State of the Art Python

[![Build status](https://img.shields.io/github/actions/workflow/status/pedRamezani/state-of-the-art-python/main.yml?branch=main)](https://github.com/pedRamezani/state-of-the-art-python/actions/workflows/main.yml?query=branch%3Amain)
[![License](https://img.shields.io/github/license/pedRamezani/state-of-the-art-python)](LICENSE)

One recommended Python package per job, with the reason, the alternatives, live release data and code you can run in the browser.

## Run it locally

You need [uv](https://docs.astral.sh/uv/) and Node.js 22.17 or newer.

```bash
make install
make web-install
make web
```

`make help` lists every command. See [docs/index.md](docs/index.md) for how the project fits together and [docs/content.md](docs/content.md) for adding a package.

## Deploy

In the GitHub repository settings, set Pages to deploy from **GitHub Actions**. Every push to `main` deploys the site, with the docs at `/docs/`. A daily workflow refreshes the numbers.

---

Repository initiated with [osprey-oss/cookiecutter-uv](https://github.com/osprey-oss/cookiecutter-uv).
