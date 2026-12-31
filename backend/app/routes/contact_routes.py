from __future__ import annotations
"""Public Contact Routes — forwards validated, rate-limited inquiries to CONTACT_EMAIL."""

from typing import Literal
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr, Field

from app.services.email_service import EmailDeliveryError, send_contact_email

router = APIRouter(prefix="/contact", tags=["Contact"])


class ContactRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    topic: Literal["general", "support", "bug", "enterprise", "security"] = "general"
    subject: str = Field(..., min_length=3, max_length=140)
    message: str = Field(..., min_length=10, max_length=4000)
    # Hidden honeypot field — real users leave it blank
    website: str = Field(default="", max_length=200)


@router.post("")
async def submit_contact_form(data: ContactRequest):
    """Forward a contact form inquiry to the owner's configured email inbox."""
    # Silently drop automated bot submissions that populate the hidden honeypot
    if data.website.strip():
        return {"message": "Thanks! Your message has been received."}

    try:
        send_contact_email(
            sender_name=data.name.strip(),
            sender_email=str(data.email).strip(),
            topic=data.topic,
            subject=data.subject.strip(),
            message=data.message.strip(),
        )
    except EmailDeliveryError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Email forwarding is temporarily unavailable. Please reach out via GitHub Issues.",
        ) from exc

    return {"message": "Thanks! Your message has been sent and we'll get back to you soon."}
