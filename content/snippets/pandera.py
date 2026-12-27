"""Check the types and values of a Polars dataframe."""

import pandera.polars as pa
import polars as pl


class Readings(pa.DataFrameModel):
    """Temperatures measured in a city."""

    city: str
    celsius: float = pa.Field(ge=-90, le=60)


good = pl.DataFrame({"city": ["Oslo"], "celsius": [4.0]})
print("Rows accepted:", Readings.validate(good).height)

bad = pl.DataFrame({"city": ["Oslo"], "celsius": [400.0]})
try:
    Readings.validate(bad)
except pa.errors.SchemaError as error:
    print("Rejected column:", error.schema.name)
