cat > pyproject.toml <<'TOML'
[project]
name = "weather"
version = "0.1.0"
dependencies = ["httpx"]
TOML
echo "import requests" > weather.py
deptry --no-ansi . 2>&1 | grep DEP
