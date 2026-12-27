cat > report.py <<'PY'
def double(value: int) -> int:
    return value * 2

double("21")
PY
mypy --strict report.py
