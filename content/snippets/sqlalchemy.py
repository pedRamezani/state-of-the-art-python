"""Store and query typed objects in SQLite."""

from sqlalchemy import create_engine, select
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    Session,
    mapped_column,
)


class Base(DeclarativeBase):
    """Base class of all tables."""


class City(Base):
    """A city and its average temperature."""

    __tablename__ = "city"
    name: Mapped[str] = mapped_column(primary_key=True)
    celsius: Mapped[float]


engine = create_engine("sqlite://")
Base.metadata.create_all(engine)

with Session(engine) as session:
    session.add(City(name="Oslo", celsius=6))
    session.add(City(name="Lisbon", celsius=21))
    session.commit()
    warm = select(City.name).where(City.celsius > 10)
    print(session.scalars(warm).all())
