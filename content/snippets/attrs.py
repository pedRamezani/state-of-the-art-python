"""Define a class with a converter and a validator."""

from attrs import define, field, validators


@define
class Booking:
    """A hotel booking."""

    guest: str = field(converter=str.strip)
    nights: int = field(validator=validators.gt(0))


print(Booking(guest="  Ada ", nights=3))

try:
    Booking(guest="Alan", nights=0)
except ValueError as error:
    print(error)
