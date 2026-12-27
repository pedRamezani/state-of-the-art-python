"""Draw a labelled chart and save it as an image."""

from pathlib import Path

import matplotlib as mpl

mpl.use("agg")
import matplotlib.pyplot as plt

figure, axes = plt.subplots(layout="constrained")
axes.plot([1, 2, 3, 4], [4, 8, 19, 23], marker="o")
axes.set(title="Oslo", xlabel="Month", ylabel="°C")
figure.savefig("oslo.svg")

print("Saved:", Path("oslo.svg").exists())
