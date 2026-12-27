cat > report.py <<'PY'
def double(value: int) -> int:
    return value * 2

double("21")
PY
pyrefly check --preset strict --output-format min-text report.py
