"""Try again when the network fails, but not on other errors."""

import stamina
from stamina.instrumentation import RetryDetails

answers = iter([ConnectionError(), TimeoutError(), "4 degrees"])


@stamina.retry(on=OSError, attempts=5, wait_initial=0.01)
def fetch_weather() -> str:
    """Pretend to call a service that fails twice."""
    answer = next(answers)
    if isinstance(answer, Exception):
        raise answer
    return answer


def report(details: RetryDetails) -> None:
    """Print each retry. By default, stamina logs them."""
    print(f"Retry {details.retry_num}: {details.caused_by!r}")


stamina.instrumentation.set_on_retry_hooks([report])
print(fetch_weather())
