"""Average the temperature per city by querying a CSV file."""

from pathlib import Path

import duckdb

Path("readings.csv").write_text("""\
city,celsius
Oslo,4
Oslo,8
Lisbon,19
Lisbon,23
""")

averages = duckdb.execute("""
    SELECT city, avg(celsius) AS average
    FROM 'readings.csv'
    GROUP BY city
    ORDER BY average
""").fetchall()

for city, average in averages:
    print(f"{city}: {average:.1f} °C")
