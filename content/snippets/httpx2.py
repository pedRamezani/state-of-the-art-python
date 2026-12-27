"""Call an API. A stand-in server replies, so this runs offline."""

import httpx2


def server(request: httpx2.Request) -> httpx2.Response:
    """Pretend to be the weather service."""
    city = request.url.params["city"]
    return httpx2.Response(
        200, json={"city": city, "celsius": 4}
    )


with httpx2.Client(
    base_url="https://weather.example",
    transport=httpx2.MockTransport(server),
    timeout=5,
) as client:
    response = client.get("/now", params={"city": "Oslo"})
    response.raise_for_status()
    print(response.json())
