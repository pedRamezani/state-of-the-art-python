"""Turn untrusted JSON into typed objects."""

from datetime import date

from pydantic import BaseModel, Field, ValidationError


class Booking(BaseModel):
    """A hotel booking."""

    guest: str
    arrival: date
    nights: int = Field(gt=0)


booking = Booking.model_validate_json(
    '{"guest": "Ada", "arrival": "2027-03-01", "nights": "3"}'
)
print(booking.arrival.year, booking.nights + 1)

try:
    Booking(guest="Alan", arrival=date(2027, 3, 1), nights=0)
except ValidationError as error:
    print(error.errors()[0]["msg"])
