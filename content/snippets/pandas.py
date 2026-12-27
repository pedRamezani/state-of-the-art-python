"""Average the temperature per city."""

import pandas as pd

readings = pd.DataFrame({
    "city": ["Oslo", "Oslo", "Lisbon", "Lisbon"],
    "celsius": [4, 8, 19, 23],
})

averages = (
    readings.groupby("city")["celsius"].mean().sort_values()
)

for city, average in averages.items():
    print(f"{city}: {average:.1f} °C")
