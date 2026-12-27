"""Read a sheet from an Excel file."""

import xlsxwriter
from python_calamine import CalamineWorkbook

with xlsxwriter.Workbook("readings.xlsx") as book:
    sheet = book.add_worksheet("2026")
    sheet.write_row("A1", ["city", "celsius"])
    sheet.write_row("A2", ["Oslo", 4.5])

workbook = CalamineWorkbook.from_path("readings.xlsx")
print(workbook.sheet_names)
for row in workbook.get_sheet_by_name("2026").to_python():
    print(row)
