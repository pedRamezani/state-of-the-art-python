cat > report.py <<'PY'
def double(value: int) -> int:
    return value * 2

double("21")
PY
ty check --output-format concise report.py
