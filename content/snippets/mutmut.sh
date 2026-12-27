cat > pyproject.toml <<'TOML'
[tool.mutmut]
source_paths = ["shop.py"]
TOML
cat > shop.py <<'PY'
def is_free_shipping(total):
    return total >= 50
PY
mkdir tests
cat > tests/test_shop.py <<'PY'
from shop import is_free_shipping

def test_free_shipping():
    assert is_free_shipping(80)
PY
mutmut run > /dev/null
mutmut results
