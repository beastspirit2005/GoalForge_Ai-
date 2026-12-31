"""Tests for public POST /contact email forwarding, honeypot, validation, and rate limiting."""

from unittest.mock import patch
import httpx
import pytest

from app.main import app
from app.middleware.rate_limit import CONTACT_REQUESTS
from app.services.email_service import EmailDeliveryError


def _valid_payload(**overrides):
    base = {
        "name": "Priya Nair",
        "email": "priya@example.com",
        "topic": "support",
        "subject": "Docker compose setup help",
        "message": "Hi team, I need help configuring SMTP relay for our self-hosted deployment.",
        "website": "",
    }
    base.update(overrides)
    return base


@pytest.mark.asyncio
async def test_contact_forwards_email_successfully():
    CONTACT_REQUESTS.clear()
    transport = httpx.ASGITransport(app=app)
    with patch("app.routes.contact_routes.send_contact_email") as mock_send:
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.post("/contact", json=_valid_payload())
    assert resp.status_code == 200
    assert "Thanks" in resp.json()["message"]
    mock_send.assert_called_once()
    kwargs = mock_send.call_args.kwargs
    assert kwargs["sender_email"] == "priya@example.com"
    assert kwargs["topic"] == "support"


@pytest.mark.asyncio
async def test_contact_honeypot_silently_drops_spam():
    CONTACT_REQUESTS.clear()
    transport = httpx.ASGITransport(app=app)
    with patch("app.routes.contact_routes.send_contact_email") as mock_send:
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.post("/contact", json=_valid_payload(website="https://spam.bot"))
    assert resp.status_code == 200
    mock_send.assert_not_called()


@pytest.mark.asyncio
async def test_contact_invalid_email_returns_422():
    CONTACT_REQUESTS.clear()
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post("/contact", json=_valid_payload(email="not-an-email"))
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_contact_smtp_error_returns_503():
    CONTACT_REQUESTS.clear()
    transport = httpx.ASGITransport(app=app)
    with patch("app.routes.contact_routes.send_contact_email", side_effect=EmailDeliveryError("boom")):
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.post("/contact", json=_valid_payload())
    assert resp.status_code == 503


@pytest.mark.asyncio
async def test_contact_rate_limit_blocks_sixth_request():
    CONTACT_REQUESTS.clear()
    transport = httpx.ASGITransport(app=app)
    with patch("app.routes.contact_routes.send_contact_email"):
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            for _ in range(5):
                r = await client.post("/contact", json=_valid_payload())
                assert r.status_code == 200
            r_limited = await client.post("/contact", json=_valid_payload())
            assert r_limited.status_code == 429
    CONTACT_REQUESTS.clear()
