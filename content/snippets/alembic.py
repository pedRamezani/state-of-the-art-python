"""Compare models with a database, and write the migration."""

from alembic.autogenerate import (
    produce_migrations,
    render_python_code,
)
from alembic.migration import MigrationContext
from sqlalchemy import (
    Column,
    MetaData,
    String,
    Table,
    create_engine,
    text,
)

models = MetaData()
name = Column("name", String, primary_key=True)
Table("city", models, name, Column("country", String))

old = "CREATE TABLE city (name VARCHAR PRIMARY KEY NOT NULL)"

with create_engine("sqlite://").connect() as connection:
    connection.execute(text(old))
    context = MigrationContext.configure(connection)
    migration = produce_migrations(context, models)

# In a project, a command writes this to a file for review:
#   alembic revision --autogenerate -m "Add country"
print("def upgrade():")
print("    " + render_python_code(migration.upgrade_ops))
