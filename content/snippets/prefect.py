"""Turn plain functions into a flow with retries."""

from prefect import flow, task


@task(retries=2, retry_delay_seconds=1)
def load(city: str) -> list[int]:
    """Load the temperatures of a city."""
    return {"Oslo": [4, 8], "Lisbon": [19, 23]}[city]


@flow
def report(cities: list[str]) -> dict[str, float]:
    """Average the temperatures of every city."""
    loaded = {city: load.submit(city) for city in cities}
    return {
        city: sum(future.result()) / len(future.result())
        for city, future in loaded.items()
    }


print(report(["Oslo", "Lisbon"]))
