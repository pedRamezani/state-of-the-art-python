"""Declare an endpoint and get validation and docs for it."""

from typing import Annotated

from fastapi import FastAPI, Query

app = FastAPI()


@app.get("/convert")
async def convert(
    celsius: Annotated[float, Query(ge=-273.15)],
) -> dict[str, float]:
    """Convert a temperature to Fahrenheit."""
    return {"fahrenheit": celsius * 9 / 5 + 32}


# FastAPI wrote this description from the function above.
endpoint = app.openapi()["paths"]["/convert"]["get"]
print(endpoint["description"])
print(endpoint["parameters"][0]["schema"])
