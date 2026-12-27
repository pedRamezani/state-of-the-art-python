"""Open a window with a button that counts its clicks."""

import sys

from PySide6.QtWidgets import QApplication, QPushButton


class Counter(QPushButton):
    """A button that counts its clicks."""

    def __init__(self) -> None:
        """Start at zero."""
        super().__init__("Clicks: 0")
        self.clicks = 0
        self.clicked.connect(self.count)

    def count(self) -> None:
        """Count a click."""
        self.clicks += 1
        self.setText(f"Clicks: {self.clicks}")


app = QApplication(sys.argv)
counter = Counter()
counter.show()
sys.exit(app.exec())
