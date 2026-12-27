"""Give the next run an empty directory, and forget what earlier runs left behind."""

import importlib
import linecache
import logging
import os
import shutil
import sys
from pathlib import Path

WORKSPACE = Path("/home/pyodide/snippet")

# Bytecode is matched by timestamp in seconds, so a quick edit could run the old code.
sys.dont_write_bytecode = True
os.environ["MPLBACKEND"] = "agg"

os.chdir("/")
shutil.rmtree(WORKSPACE, ignore_errors=True)
WORKSPACE.mkdir(parents=True)
os.chdir(WORKSPACE)

# Without this, an edited test file would not be imported again.
for name, module in list(sys.modules.items()):
    if str(getattr(module, "__file__", None) or "").startswith(str(WORKSPACE)):
        del sys.modules[name]
importlib.invalidate_caches()
linecache.clearcache()
logging.getLogger().handlers.clear()
