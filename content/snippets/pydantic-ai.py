"""Give a model a tool and get a typed answer back."""

from pydantic import BaseModel
from pydantic_ai import Agent


class Advice(BaseModel):
    """What to wear today."""

    coat: bool
    reason: str


agent = Agent("anthropic:claude-sonnet-5-6", output_type=Advice)


@agent.tool_plain
def temperature(city: str) -> int:
    """Return the temperature of a city in Celsius."""
    return {"Oslo": 4, "Lisbon": 21}.get(city, 15)


result = agent.run_sync("Do I need a coat in Oslo?")
print(result.output.coat, result.output.reason)
