"""Extract the text of a PDF, without OCR."""

from fpdf import FPDF
from liteparse import LiteParse

# Write a small PDF first, so that this example needs no file.
invoice = FPDF()
invoice.add_page()
invoice.set_font("Helvetica")
invoice.cell(text="Invoice 42", new_x="LMARGIN", new_y="NEXT")
invoice.cell(text="Total: 20 euros")
invoice.output("invoice.pdf")

result = LiteParse(ocr_enabled=False).parse("invoice.pdf")
print(result.text.strip())
