"""Log through the standard library, with context attached."""

import logging
import sys

logging.basicConfig(
    stream=sys.stdout,
    level=logging.INFO,
    format="%(levelname)s | %(name)s | %(message)s",
)

logger = logging.getLogger("shop")
logger.info("Received %d euros for order %d", 20, 42)
logger.debug("Hidden, because the level is INFO")
logger.warning("The receipt is delayed")
