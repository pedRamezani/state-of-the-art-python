"""Change one cell and keep the rest of the workbook."""

from openpyxl import Workbook, load_workbook

original = Workbook()
original.active.append(["city", "celsius"])
original.active.append(["Oslo", 4])
original.save("readings.xlsx")

book = load_workbook("readings.xlsx")
book.active["B2"] = 6
book.save("readings.xlsx")

for row in load_workbook("readings.xlsx").active.values:
    print(row)
