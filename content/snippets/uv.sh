uv init --quiet weather
cd weather
uv add --quiet httpx
uv run python -c "import httpx; print(httpx.__name__, 'is ready')"
