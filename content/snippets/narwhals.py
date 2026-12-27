"""Accept pandas and Polars dataframes in one function."""

import narwhals as nw
import pandas as pd
import polars as pl
from narwhals.typing import IntoFrameT


def add_fahrenheit(native: IntoFrameT) -> IntoFrameT:
    """Return the same kind of dataframe that came in."""
    frame = nw.from_native(native)
    fahrenheit = nw.col("celsius") * 9 / 5 + 32
    return frame.with_columns(fahrenheit=fahrenheit).to_native()


data = {"celsius": [0.0, 100.0]}
for library in (pd, pl):
    result = add_fahrenheit(library.DataFrame(data))
    values = result["fahrenheit"].to_list()
    print(type(result).__module__.split(".")[0], values)
