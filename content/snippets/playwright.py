"""Tick a to-do in a real browser."""

from playwright.sync_api import expect, sync_playwright

PAGE = """
<label><input type="checkbox"> Water the plants</label>
"""

with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page()
    page.set_content(PAGE)

    todo = page.get_by_label("Water the plants")
    todo.check()
    expect(todo).to_be_checked()

    browser.close()
