"""Convert PDF, Word, slides or web pages to Markdown."""

from docling.document_converter import DocumentConverter

converter = DocumentConverter()

for source in ("report.pdf", "minutes.docx"):
    result = converter.convert(source)
    print(result.document.export_to_markdown())
