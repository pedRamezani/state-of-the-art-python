"""Turn a random walk of ten million steps into one image."""

import datashader as ds
import datashader.transfer_functions as tf
import numpy as np
import pandas as pd

rng = np.random.default_rng(7)
steps = rng.normal(size=(10_000_000, 2))
walk = pd.DataFrame(steps.cumsum(axis=0), columns=["x", "y"])

canvas = ds.Canvas(plot_width=800, plot_height=500)
counts = canvas.points(walk, "x", "y")
image = tf.shade(counts, cmap=["lightblue", "darkblue"])
image.to_pil().save("walk.png")

print("Points drawn:", int(counts.sum()))
