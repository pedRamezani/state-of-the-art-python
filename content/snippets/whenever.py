"""Sleep for eight hours in the night the clocks change."""

from whenever import PlainDateTime, ZonedDateTime

bedtime = ZonedDateTime(2027, 3, 27, 22, tz="Europe/Paris")
alarm = bedtime.add(hours=8)

print("Alarm in Paris:", alarm.format_iso())
new_york = alarm.to_tz("America/New_York")
print("In New York:", new_york.format_iso())

# This time does not exist, because the clocks skip it.
skipped = PlainDateTime(2027, 3, 28, 2, 30)
try:
    skipped.assume_tz("Europe/Paris", disambiguation="raise")
except ValueError as error:
    print(type(error).__name__)
