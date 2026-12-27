"""Describe a chart by mapping columns to axes and colours."""

import altair as alt
import polars as pl

readings = pl.DataFrame({
    "month": [1, 2, 3, 1, 2, 3],
    "celsius": [4, 8, 11, 15, 19, 23],
    "city": ["Oslo"] * 3 + ["Lisbon"] * 3,
})

chart = (
    alt
    .Chart(readings, width="container", height=290)
    .mark_line(point=True)
    .encode(x="month:O", y="celsius:Q", color="city:N")
    .interactive()
)
chart.save("cities.html")

print("Drag or scroll inside the chart to move it.")
