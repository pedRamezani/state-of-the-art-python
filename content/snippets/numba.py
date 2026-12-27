"""Compile a numerical loop to machine code."""

import numpy as np
from numba import njit


@njit
def longest_run(values: np.ndarray) -> int:
    """Find the longest run of rising values."""
    best = current = 1
    for i in range(1, len(values)):
        current = (
            current + 1 if values[i] > values[i - 1] else 1
        )
        best = max(best, current)
    return best


values = np.random.default_rng(7).random(50_000_000)
print("Longest rise:", longest_run(values))
