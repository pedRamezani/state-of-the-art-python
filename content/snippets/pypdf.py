"""Extract the text of a PDF."""

from io import BytesIO

from fpdf import FPDF
from pypdf import PdfReader

# Write a small PDF first, so that this example needs no file.
invoice = FPDF()
invoice.set_font("Helvetica")
for line in ("Invoice 42", "Total: 20 euros"):
    invoice.add_page()
    invoice.cell(text=line)

reader = PdfReader(BytesIO(invoice.output()))
for number, page in enumerate(reader.pages, start=1):
    print(f"Page {number}: {page.extract_text()}")
