"""Normalise every column without writing a loop."""

import numpy as np

samples = np.array([[1.0, 200.0], [2.0, 400.0], [3.0, 600.0]])

centred = samples - samples.mean(axis=0)
scaled = centred / np.abs(centred).max(axis=0)

print(scaled.tolist())
print((scaled.T @ scaled).tolist())
