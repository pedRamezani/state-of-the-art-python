"""Read a scanned PDF with an OCR model."""

from chandra import (
    BatchInputItem,
    InferenceManager,
    load_file,
)

pages = load_file("scan.pdf", {"page_range": "1-3"})

manager = InferenceManager(method="hf")
results = manager.generate([
    BatchInputItem(image=page, prompt_type="ocr_layout")
    for page in pages
])

for result in results:
    print(result.markdown)
