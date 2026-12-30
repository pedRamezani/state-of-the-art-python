"""Format the last error like Python does, but without Pyodide's own frames."""

import json
import sys
from pathlib import Path
from traceback import StackSummary, TracebackException

INTERNAL = tuple(f"{Path(sys.modules[name].__file__ or '').parent}/" for name in ("_pyodide", "pyodide"))

report = TracebackException.from_exception(sys.last_value)  # ty: ignore[invalid-argument-type]
pending = [report]
while pending:
    error = pending.pop()
    frames = [frame for frame in error.stack or () if not frame.filename.startswith(INTERNAL)]
    # Syntax errors have no other frames, and an empty stack would still print its heading.
    error.stack = StackSummary.from_list(frames) if frames else None  # ty: ignore[invalid-assignment]
    pending.extend(filter(None, (error.__cause__, error.__context__, *(error.exceptions or ()))))

# A syntax error shows its code first, indented, and a message can have several lines.
lines = "".join(report.format_exception_only()).splitlines()
summary = next(line for line in lines if not line.startswith(" "))

json.dumps({"message": "".join(report.format()).rstrip(), "summary": summary})
