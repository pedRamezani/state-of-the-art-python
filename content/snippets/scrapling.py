"""Pick data out of a page with CSS selectors."""

from scrapling.parser import Selector

page = Selector("""
<ul>
  <li><b>Oslo</b> <i>4</i></li>
  <li><b>Lisbon</b> <i>21</i></li>
</ul>
""")

for city in page.css("li"):
    name = city.css("b::text").get()
    print(name, city.css("i::text").get())
