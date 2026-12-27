"""Decode and validate JSON in one step."""

import msgspec


class Booking(msgspec.Struct):
    """A hotel booking."""

    guest: str
    nights: int


booking = msgspec.json.decode(
    b'{"guest": "Ada", "nights": 3}', type=Booking
)
print(booking)

try:
    msgspec.json.decode(
        b'{"guest": "Alan", "nights": "3"}', type=Booking
    )
except msgspec.ValidationError as error:
    print(error)
