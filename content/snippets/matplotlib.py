"""Draw a labelled chart and save it as an image."""

import matplotlib.pyplot as plt

months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]

figure, axes = plt.subplots(
    figsize=(6, 3.5), layout="constrained"
)
axes.plot(
    months, [-3, -2, 2, 7, 13, 17], marker="o", label="Oslo"
)
axes.plot(
    months, [12, 13, 15, 16, 19, 22], marker="s", label="Lisbon"
)
axes.set(title="Average temperature", ylabel="°C")
axes.legend()
figure.savefig("temperature.svg")

print("Saved temperature.svg")
