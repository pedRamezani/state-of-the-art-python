"""Write a query once and see the SQL for two engines."""

import ibis

readings = ibis.table(
    {"city": "string", "celsius": "float64"}, name="readings"
)
averages = readings.group_by("city").agg(
    average=readings.celsius.mean()
)

for engine in ("duckdb", "bigquery"):
    print(f"-- {engine}")
    print(ibis.to_sql(averages, dialect=engine))
