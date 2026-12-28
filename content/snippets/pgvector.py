"""Find the nearest vectors in PostgreSQL with SQLAlchemy."""

from pgvector.sqlalchemy import VECTOR
from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    Session,
    mapped_column,
)


class Base(DeclarativeBase):
    """Base class of all tables."""


class Note(Base):
    """A text and its vector."""

    __tablename__ = "note"
    body: Mapped[str] = mapped_column(primary_key=True)
    embedding: Mapped[list[float]] = mapped_column(VECTOR(2))


engine = create_engine("postgresql+psycopg://localhost/notes")
enable = text("CREATE EXTENSION IF NOT EXISTS vector")

with Session(engine) as session:
    session.execute(enable)
    Base.metadata.create_all(session.connection())
    session.add(Note(body="Kitten naps", embedding=[0.8, 0.2]))
    session.add(Note(body="Stocks fell", embedding=[0.1, 0.9]))

    distance = Note.embedding.cosine_distance([0.9, 0.1])
    nearest = select(Note.body).order_by(distance).limit(1)
    print(session.scalar(nearest))
    session.commit()
