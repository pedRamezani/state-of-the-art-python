"""Describe a chart by mapping columns to axes and colours."""

import altair as alt
import polars as pl

readings = pl.DataFrame({
    "month": [1, 2, 1, 2],
    "celsius": [4, 8, 19, 23],
    "city": ["Oslo", "Oslo", "Lisbon", "Lisbon"],
})

chart = (
    alt
    .Chart(readings)
    .mark_line(point=True)
    .encode(x="month:O", y="celsius:Q", color="city:N")
    .interactive()
)

for channel, spec in chart.to_dict()["encoding"].items():
    print(channel, spec)
