"""Show a button that counts its clicks in the terminal."""

from textual.app import App, ComposeResult
from textual.widgets import Button, Footer


class Counter(App[None]):
    """A counter."""

    BINDINGS = [("q", "quit", "Quit")]
    clicks = 0

    def compose(self) -> ComposeResult:
        """Create the widgets."""
        yield Button("Clicks: 0")
        yield Footer()

    def on_button_pressed(self, event: Button.Pressed) -> None:
        """Count a click."""
        self.clicks += 1
        event.button.label = f"Clicks: {self.clicks}"


if __name__ == "__main__":
    Counter().run()
