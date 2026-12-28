"""Remember the results of a slow function."""

from functools import lru_cache


@lru_cache(maxsize=128)
def fetch_rate(currency: str) -> float:
    """Pretend to ask a slow service for an exchange rate."""
    print("Asking for", currency)
    return {"EUR": 1.0, "NOK": 11.5}[currency]


for currency in ("NOK", "EUR", "NOK", "NOK"):
    fetch_rate(currency)

print(fetch_rate.cache_info())
fetch_rate.cache_clear()
