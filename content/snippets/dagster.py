"""Describe data as assets that depend on each other."""

import dagster as dg


@dg.asset
def readings() -> list[int]:
    """Load the raw temperatures."""
    return [4, 8, 19, 23]


@dg.asset
def average(readings: list[int]) -> float:
    """Average the raw temperatures."""
    return sum(readings) / len(readings)


result = dg.materialize([readings, average])
print(result.output_for_node("average"))
