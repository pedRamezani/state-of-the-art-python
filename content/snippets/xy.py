"""Plot ten million points in an interactive chart."""

from pathlib import Path

import numpy as np
import xy

rng = np.random.default_rng(7)
x, y = rng.normal(size=(2, 10_000_000))

chart = xy.scatter_chart(xy.scatter(x, y))
chart.to_html("points.html")

print("Saved:", Path("points.html").exists())
