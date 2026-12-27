"""Log readable lines with one import."""

import sys

from loguru import logger

logger.remove()
logger.add(sys.stdout, format="{level} | {message} | {extra}")

log = logger.bind(order_id=42)
log.info("Received {amount} euros", amount=20)
log.warning("The receipt is delayed")
