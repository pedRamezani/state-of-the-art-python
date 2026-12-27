"""Crawl a practice site and follow its page links."""

import json
from collections.abc import Iterator
from pathlib import Path

import scrapy
from scrapy.crawler import CrawlerProcess


class QuotesSpider(scrapy.Spider):
    """Collect quotes, page by page."""

    name = "quotes"
    start_urls = ["https://quotes.toscrape.com/"]
    custom_settings = {
        "CLOSESPIDER_PAGECOUNT": 3,
        "FEEDS": {"quotes.json": {"format": "json"}},
    }

    def parse(
        self, response: scrapy.http.Response
    ) -> Iterator[dict[str, str] | scrapy.Request]:
        """Yield the quotes on a page, then the next page."""
        for quote in response.css(".quote"):
            yield {"author": quote.css(".author::text").get()}
        yield from response.follow_all(css=".next a")


process = CrawlerProcess({"LOG_LEVEL": "WARNING"})
process.crawl(QuotesSpider)
process.start()

quotes = json.loads(Path("quotes.json").read_text())
print("Quotes collected:", len(quotes))
print("First author:", quotes[0]["author"])
