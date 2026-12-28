"""Keep the results of a slow function on disk."""

import numpy as np
from joblib import Memory

memory = Memory("cache", verbose=0)


@memory.cache
def simulate(steps: int) -> np.ndarray:
    """Pretend to compute for hours."""
    print("Computing", steps, "steps")
    return np.arange(steps) ** 2


print(simulate(4))
print(simulate(4))

# The next run of the program finds the result, too.
print("Stored:", simulate.check_call_in_cache(4))
