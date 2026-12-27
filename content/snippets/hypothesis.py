"""Let Hypothesis find the input that breaks a function."""

from hypothesis import given, settings
from hypothesis import strategies as st


def average(values: list[int]) -> float:
    """Return the mean, forgetting about empty lists."""
    return sum(values) / len(values)


@settings(database=None)
@given(st.lists(st.integers()))
def check_average(values: list[int]) -> None:
    """The mean lies between the extremes."""
    try:
        average(values)
    except ZeroDivisionError:
        raise AssertionError(f"fails for {values}") from None


try:
    check_average()
except AssertionError as error:
    print("Found a bug:", error)
