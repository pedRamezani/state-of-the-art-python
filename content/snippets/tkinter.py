"""Open a window with a button that counts its clicks."""

import tkinter as tk
from tkinter import ttk

root = tk.Tk()
root.title("Counter")
clicks = tk.IntVar(value=0)

ttk.Label(root, textvariable=clicks).pack(padx=40, pady=10)
ttk.Button(
    root,
    text="Click",
    command=lambda: clicks.set(clicks.get() + 1),
).pack(padx=40, pady=10)

root.mainloop()
