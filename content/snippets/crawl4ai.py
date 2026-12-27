"""Turn a web page into Markdown for a language model."""

import asyncio

from crawl4ai import AsyncWebCrawler


async def main() -> None:
    """Load one page in a browser and print it."""
    async with AsyncWebCrawler() as crawler:
        result = await crawler.arun("https://example.com")
        print(result.markdown)


asyncio.run(main())
