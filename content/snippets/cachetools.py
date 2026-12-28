"""Remember a result, but only for a short time."""

import time

from cachetools import TTLCache, cached


@cached(TTLCache(maxsize=100, ttl=0.5))
def fetch_temperature(city: str) -> int:
    """Pretend to ask a weather service."""
    print("Asking for", city)
    return {"Oslo": 4, "Lisbon": 21}[city]


print(fetch_temperature("Oslo"))
print(fetch_temperature("Oslo"))

time.sleep(0.6)
print(fetch_temperature("Oslo"))
