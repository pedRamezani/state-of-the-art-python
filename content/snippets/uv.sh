uv init --quiet weather
cd weather
uv add --quiet httpx2
uv run python -c "import httpx2; print(httpx2.__name__, 'is ready')"
