cat > shop.py <<'PY'
def is_free_shipping(total):
    return total >= 50
PY
cat > test_shop.py <<'PY'
import unittest
from shop import is_free_shipping

class ShippingTest(unittest.TestCase):
    def test_free_shipping(self):
        self.assertTrue(is_free_shipping(80))
PY
cat > config.toml <<'TOML'
[cosmic-ray]
module-path = "shop.py"
timeout = 10.0
excluded-modules = []
test-command = "python -m unittest test_shop"

[cosmic-ray.distributor]
name = "local"
TOML
cosmic-ray init config.toml session.sqlite
cosmic-ray exec config.toml session.sqlite
cr-report session.sqlite | tail -n 3
