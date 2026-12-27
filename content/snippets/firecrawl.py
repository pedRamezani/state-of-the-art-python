"""Turn a web page into Markdown with a hosted service."""

import os

from firecrawl import Firecrawl

app = Firecrawl(api_key=os.environ["FIRECRAWL_API_KEY"])
page = app.scrape("https://example.com", formats=["markdown"])

print(page.markdown)
