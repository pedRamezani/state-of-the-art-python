"""Write an Excel file with a format, a formula and a chart."""

from pathlib import Path

import xlsxwriter

with xlsxwriter.Workbook("readings.xlsx") as book:
    bold = book.add_format({"bold": True})
    sheet = book.add_worksheet("2026")
    sheet.write_row("A1", ["city", "celsius"], bold)
    sheet.write_row("A2", ["Oslo", 4])
    sheet.write_row("A3", ["Lisbon", 21])
    sheet.write_formula("B4", "=AVERAGE(B2:B3)", None, 12.5)

    chart = book.add_chart({"type": "column"})
    chart.add_series({"values": "='2026'!$B$2:$B$3"})
    sheet.insert_chart("D2", chart)

print("File written:", Path("readings.xlsx").exists())
