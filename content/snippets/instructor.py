"""Extract typed data from free text."""

import instructor
from pydantic import BaseModel, Field


class Booking(BaseModel):
    """A hotel booking."""

    guest: str
    nights: int = Field(gt=0)


client = instructor.from_provider("anthropic/claude-sonnet-5-6")
booking = client.chat.completions.create(
    response_model=Booking,
    max_retries=2,
    max_tokens=1024,
    messages=[
        {"role": "user", "content": "Ada stays three nights."}
    ],
)
print(booking)
