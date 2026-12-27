"""Log events as JSON with context attached."""

import structlog

structlog.configure(
    processors=[
        structlog.processors.add_log_level,
        structlog.processors.JSONRenderer(sort_keys=True),
    ]
)

log = structlog.get_logger().bind(order_id=42)
log.info("payment_received", amount=20)
log.warning("receipt_delayed")
