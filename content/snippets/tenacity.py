"""Ask again until a job is done."""

from tenacity import (
    retry,
    retry_if_result,
    stop_after_attempt,
    wait_fixed,
)

states = iter(["queued", "running", "done"])


@retry(
    retry=retry_if_result(lambda state: state != "done"),
    wait=wait_fixed(0.01),
    stop=stop_after_attempt(10),
)
def wait_for_job() -> str:
    """Pretend to ask a service for the state of a job."""
    state = next(states)
    print("State:", state)
    return state


wait_for_job()
print("Attempts:", wait_for_job.statistics["attempt_number"])
