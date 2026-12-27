"""Build a 3D surface that can be turned with the mouse."""

import numpy as np
import plotly.graph_objects as go

x, y = np.meshgrid(
    np.linspace(-3, 3, 50), np.linspace(-3, 3, 50)
)
heights = np.exp(-(x**2 + y**2) / 3) * np.cos(2 * x)

figure = go.Figure(go.Surface(z=heights, colorscale="Blues"))
figure.update_layout(margin={"l": 0, "r": 0, "t": 0, "b": 0})
figure.write_html("surface.html", include_plotlyjs="cdn")

print("Drag the surface to turn it.")
