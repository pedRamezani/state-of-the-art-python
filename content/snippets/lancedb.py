"""Store texts with their vectors, and search by meaning."""

import lancedb

# An embedding model makes these. Real ones are much longer.
notes = [
    {"text": "Cat asleep", "year": 2024, "vector": [0.9, 0.1]},
    {"text": "Kitten naps", "year": 2026, "vector": [0.8, 0.2]},
    {"text": "Stocks fell", "year": 2026, "vector": [0.1, 0.9]},
]

# A folder on disk, without a server.
db = lancedb.connect("notes")
table = db.create_table("notes", data=notes, mode="overwrite")

question = [0.9, 0.1]  # The vector of "Where is the cat?"
found = table.search(question).where("year > 2025").limit(1)
print([row["text"] for row in found.to_list()])
