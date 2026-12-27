"""Build a 3D surface and save it as a web page."""

from pathlib import Path

import plotly.graph_objects as go

heights = [[0, 1, 0], [1, 3, 1], [0, 1, 0]]

figure = go.Figure(go.Surface(z=heights))
figure.update_layout(title="A small hill")
figure.write_html("hill.html", include_plotlyjs="cdn")

print("Saved:", Path("hill.html").exists())
