"""Turn ten million points into one image."""

import datashader as ds
import datashader.transfer_functions as tf
import numpy as np
import pandas as pd

rng = np.random.default_rng(7)
points = pd.DataFrame(
    rng.normal(size=(10_000_000, 2)), columns=["x", "y"]
)

canvas = ds.Canvas(plot_width=600, plot_height=600)
counts = canvas.points(points, "x", "y")
tf.shade(counts, how="eq_hist").to_pil().save("points.png")

print("Points drawn:", int(counts.sum()))
