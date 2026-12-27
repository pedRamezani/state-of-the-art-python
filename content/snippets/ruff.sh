cat > report.py <<'PY'
import os
from typing import Optional

def label( name:Optional[str] )->str:
    return 'unknown' if name == None else name
PY
ruff check --select E,F,UP --fix --unsafe-fixes --quiet report.py
ruff format --quiet report.py
cat report.py
