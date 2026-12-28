"""Store a meeting in UTC, and show it in local time."""

from datetime import UTC, datetime, timedelta
from zoneinfo import ZoneInfo

meeting = datetime(2027, 3, 27, 22, tzinfo=UTC)

for name in ("America/New_York", "Europe/Paris"):
    print(meeting.astimezone(ZoneInfo(name)).isoformat())

# Add hours in UTC. In local time, Python ignores that the
# clocks change in this night.
later = meeting + timedelta(hours=8)
print(later.astimezone(ZoneInfo("Europe/Paris")).isoformat())
