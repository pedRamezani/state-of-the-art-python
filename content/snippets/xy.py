"""Plot a random walk of ten million steps you can zoom into."""

import numpy as np
import xy

rng = np.random.default_rng(7)
x, y = rng.normal(size=(2, 10_000_000)).cumsum(axis=1)

chart = xy.scatter_chart(xy.scatter(x, y))
chart.to_html("walk.html")
chart.to_png("walk.png")

print("Points drawn:", len(x))
