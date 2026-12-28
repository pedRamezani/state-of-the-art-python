"""Find the text that answers a question best."""

from sentence_transformers import SentenceTransformer

texts = [
    "The office is closed on public holidays.",
    "Return an item within 30 days to get your money back.",
    "Parcels usually arrive after two working days.",
]

# Downloads the model on the first run.
model = SentenceTransformer("all-MiniLM-L6-v2")
documents = model.encode_document(texts)
question = model.encode_query("Can I get a refund?")

scores = model.similarity(question, documents)
print(texts[int(scores.argmax())])
