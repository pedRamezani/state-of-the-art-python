"""Turn a typed function into a command-line app."""

import typer

app = typer.Typer()


@app.command()
def greet(name: str, count: int = 1) -> None:
    """Greet someone."""
    for _ in range(count):
        typer.echo(f"Hello, {name}!")


# In a script, call app() to read the real arguments.
app(["Ada", "--count", "2"], standalone_mode=False)
