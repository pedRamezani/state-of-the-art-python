"""Define a small immutable value."""

from dataclasses import dataclass, replace


@dataclass(frozen=True, slots=True, kw_only=True)
class Point:
    """A position on a map."""

    x: float
    y: float = 0.0


start = Point(x=1.5)
end = replace(start, y=4.0)

print(end)
print(start == Point(x=1.5))
