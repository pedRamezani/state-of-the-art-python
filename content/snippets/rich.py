"""Print an aligned table to the terminal."""

from rich.console import Console
from rich.table import Table

table = Table(box=None, pad_edge=False)
table.add_column("City", style="cyan")
table.add_column("Average", justify="right")
table.add_row("Oslo", "6.0 °C")
table.add_row("Lisbon", "21.0 °C")

Console(width=40).print(table)
