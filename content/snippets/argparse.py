"""Read command-line arguments without installing anything."""

import argparse

parser = argparse.ArgumentParser(description="Greet someone.")
parser.add_argument("name")
parser.add_argument("--count", type=int, default=1)

# In a script, leave the list out to read the real arguments.
arguments = parser.parse_args(["Ada", "--count", "2"])

for _ in range(arguments.count):
    print(f"Hello, {arguments.name}!")
