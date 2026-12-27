"""Show a bordered message until q is pressed."""

from pyratatui import Block, Frame, Paragraph, run_app


def draw(frame: Frame) -> None:
    """Draw one frame."""
    message = Paragraph.from_string("Press q to quit.")
    border = Block().bordered().title("Weather")
    frame.render_widget(message.block(border), frame.area)


run_app(draw, on_key=lambda event: event.code == "q")
