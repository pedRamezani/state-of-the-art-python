"""Average the temperature per city."""

import polars as pl

readings = pl.DataFrame({
    "city": ["Oslo", "Oslo", "Lisbon", "Lisbon"],
    "celsius": [4, 8, 19, 23],
})

averages = (
    readings
    .lazy()
    .group_by("city")
    .agg(pl.col("celsius").mean().alias("average"))
    .sort("average")
    .collect()
)

for city, average in averages.iter_rows():
    print(f"{city}: {average:.1f} °C")
