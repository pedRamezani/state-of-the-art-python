"""Test a function without installing anything."""

import io
import unittest


def slugify(title: str) -> str:
    """Turn a title into a slug."""
    return "-".join(title.lower().split())


class SlugifyTest(unittest.TestCase):
    """Tests for slugify."""

    def test_replaces_spaces(self) -> None:
        """Words are joined with hyphens."""
        self.assertEqual(slugify("Hello World"), "hello-world")


suite = unittest.defaultTestLoader.loadTestsFromTestCase(
    SlugifyTest
)
result = unittest.TextTestRunner(io.StringIO()).run(suite)
print("Tests run:", result.testsRun)
print("Passed:", result.wasSuccessful())
