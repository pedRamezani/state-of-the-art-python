"""Run one test with several inputs."""

from pathlib import Path

import pytest

Path("test_slug.py").write_text("""\
import pytest

def slugify(title):
    return "-".join(title.lower().split())

@pytest.mark.parametrize(("title", "slug"), [
    ("Hello World", "hello-world"),
    ("  Spaces  ", "spaces"),
])
def test_slugify(title, slug):
    assert slugify(title) == slug
""")

result = pytest.main(["-qq", "-p", "no:cacheprovider"])
print("Result:", pytest.ExitCode(result).name)
