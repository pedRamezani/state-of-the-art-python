"""Convert a PDF to Markdown."""

from pathlib import Path

from marker.converters.pdf import PdfConverter
from marker.models import create_model_dict
from marker.output import text_from_rendered

convert = PdfConverter(artifact_dict=create_model_dict())
text, _, images = text_from_rendered(convert("report.pdf"))

Path("report.md").write_text(text, encoding="utf-8")
print("Images found:", len(images))
