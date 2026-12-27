"""Define a notebook as a normal Python file and run it."""

import marimo

app = marimo.App()


@app.cell
def _():
    celsius = 21
    return (celsius,)


@app.cell
def _(celsius):
    # Runs again whenever celsius changes.
    fahrenheit = celsius * 9 / 5 + 32
    return (fahrenheit,)


outputs, variables = app.run()
print(variables["fahrenheit"])
