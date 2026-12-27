"""Move slow work out of a web request."""

from celery import Celery

app = Celery(
    "shop",
    broker="redis://localhost",
    backend="redis://localhost",
)


@app.task(autoretry_for=(OSError,), retry_backoff=True)
def send_receipt(order_id: int) -> str:
    """Send a receipt, trying again if the network fails."""
    return f"Sent receipt {order_id}"


# In the web app. A worker process picks this up:
#   celery -A shop worker
result = send_receipt.delay(42)
print(result.get(timeout=10))
