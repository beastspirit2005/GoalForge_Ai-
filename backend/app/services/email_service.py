'''Email service – sends transactional emails via Brevo SMTP.'''

import html as html_lib
import logging
import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.core.config import settings

logger = logging.getLogger("goalforge")


class EmailDeliveryError(RuntimeError):
    '''Raised when a transactional email cannot be sent.'''


def _env_or_setting(name: str, default=None):
    value = os.getenv(name)
    if value is not None:
        return value
    return getattr(settings, name, default)


def _get_smtp_config():
    return {
        "host": _env_or_setting("SMTP_HOST") or "",
        "port": int(_env_or_setting("SMTP_PORT", 587) or 587),
        "user": _env_or_setting("SMTP_USER") or "",
        "password": _env_or_setting("SMTP_PASSWORD") or "",
        "from_email": _env_or_setting("SMTP_FROM_EMAIL") or "",
        "from_name": _env_or_setting("SMTP_FROM_NAME") or "GoalForge AI",
    }


def is_email_configured() -> bool:
    cfg = _get_smtp_config()
    return bool(cfg["host"] and cfg["port"] and cfg["user"] and cfg["password"])


def is_demo_mode() -> bool:
    return settings.DEMO_MODE


def _sanitize_header(value: str) -> str:
    """Strip CR/LF characters to prevent SMTP header injection."""
    return value.replace("\r", " ").replace("\n", " ").strip()


def _send_email(
    to_email: str,
    subject: str,
    text: str,
    html: str,
    reply_to: str | None = None,
):
    # Skip actual email sending if DEMO_MODE is explicitly enabled
    if is_demo_mode():
        logger.info("[DEMO MODE] Skipping SMTP email sending to %s.", to_email)
        return

    cfg = _get_smtp_config()
    if not is_email_configured():
        raise EmailDeliveryError("Mailing service (SMTP) is not configured on this server.")

    from_addr = cfg["from_email"] or cfg["user"]

    msg = MIMEMultipart("alternative")
    msg["Subject"] = _sanitize_header(subject)
    msg["From"] = f'{_sanitize_header(cfg["from_name"])} <{_sanitize_header(from_addr)}>'
    msg["To"] = _sanitize_header(to_email)
    if reply_to:
        msg["Reply-To"] = _sanitize_header(reply_to)

    msg.attach(MIMEText(text, "plain"))
    msg.attach(MIMEText(html, "html"))

    try:
        logger.info("Connecting to SMTP %s:%s", cfg["host"], cfg["port"])
        with smtplib.SMTP(cfg["host"], cfg["port"], timeout=15) as server:
            server.starttls()
            server.login(cfg["user"], cfg["password"])
            server.sendmail(from_addr, to_email, msg.as_string())
            logger.info("Email sent successfully to %s", to_email)
    except Exception as e:
        raise EmailDeliveryError(f"Failed to send email to {to_email}: {e}") from e


def send_contact_email(
    sender_name: str,
    sender_email: str,
    topic: str,
    subject: str,
    message: str,
):
    """Forward a public /contact submission to the configured CONTACT_EMAIL inbox."""
    recipient = settings.contact_recipient_email
    if not recipient and not is_demo_mode():
        raise EmailDeliveryError(
            "Contact recipient email (CONTACT_EMAIL) is not configured on this server."
        )

    safe_topic = _sanitize_header(topic.title())
    safe_subject = _sanitize_header(subject)
    safe_name = _sanitize_header(sender_name)
    safe_email = _sanitize_header(sender_email)

    text_body = (
        f"New GoalForge AI contact submission\n"
        f"Topic: {safe_topic}\n"
        f"From: {safe_name} <{safe_email}>\n"
        f"Subject: {safe_subject}\n\n"
        f"{message}\n"
    )

    escaped_message = html_lib.escape(message).replace("\n", "<br>")
    html_body = f"""
    <html>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.5; color: #18181b;">
        <h2 style="margin: 0 0 12px; color: #4f46e5;">GoalForge AI — Contact Inquiry</h2>
        <div style="background: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 8px; padding: 14px; margin-bottom: 16px;">
          <p style="margin: 4px 0;"><strong>Topic:</strong> {html_lib.escape(safe_topic)}</p>
          <p style="margin: 4px 0;"><strong>From:</strong> {html_lib.escape(safe_name)} &lt;{html_lib.escape(safe_email)}&gt;</p>
          <p style="margin: 4px 0;"><strong>Subject:</strong> {html_lib.escape(safe_subject)}</p>
        </div>
        <div style="padding: 12px 0; font-size: 14px;">{escaped_message}</div>
        <hr style="border: 0; border-top: 1px solid #e4e4e7; margin: 20px 0;" />
        <p style="color: #71717a; font-size: 12px;">Reply directly to this email to respond to {html_lib.escape(safe_name)}.</p>
      </body>
    </html>
    """

    _send_email(
        to_email=recipient or "demo@localhost",
        subject=f"[GoalForge Contact · {safe_topic}] {safe_subject}",
        text=text_body,
        html=html_body,
        reply_to=safe_email,
    )


def send_approval_email(to_email: str, user_name: str, role: str):
    text = f'''
    Hello {user_name},

    Your GoalForge AI account has been approved by the administrator.
    You can now log in with the role: {role}.

    Welcome aboard!
    '''

    html = f'''
    <html>
      <body style="font-family: sans-serif; line-height: 1.5; color: #333;">
        <h2 style="color: #4f46e5;">Welcome to GoalForge AI</h2>
        <p>Hello {user_name},</p>
        <p>Your account has been <strong>approved</strong> by the administrator.</p>
        <p>You can now log in and access the dashboard with the role: <strong>{role}</strong>.</p>
        <br>
        <p>Welcome aboard!</p>
      </body>
    </html>
    '''

    _send_email(to_email, "Your GoalForge AI Account has been Approved", text, html)



def send_otp_email(to_email: str, user_name: str, otp_code: str):
    text = f'''
    Hello {user_name},

    Your GoalForge AI one-time login code is: {otp_code}

    This code will expire in 10 minutes. Do not share it with anyone.
    '''

    html = f'''
    <html>
      <body style="font-family: sans-serif; line-height: 1.5; color: #333;">
        <h2 style="color: #4f46e5;">GoalForge AI - Login Code</h2>
        <p>Hello {user_name},</p>
        <p>Your one-time login code is:</p>
        <div style="margin: 24px 0; text-align: center;">
          <span style="display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #4f46e5; background: #f0f0ff; padding: 16px 32px; border-radius: 12px; border: 2px dashed #4f46e5;">
            {otp_code}
          </span>
        </div>
        <p style="color: #666; font-size: 13px;">This code expires in 10 minutes. Do not share it with anyone.</p>
      </body>
    </html>
    '''

    _send_email(to_email, f"Your GoalForge AI Login Code: {otp_code}", text, html)


def send_pending_approval_notification(to_email: str, superadmin_name: str, new_user_name: str, new_user_email: str, new_user_role: str):
    text = f'''
    Hello {superadmin_name},

    A new user has registered on GoalForge AI and is pending approval:

    Name: {new_user_name}
    Email: {new_user_email}
    Role: {new_user_role}

    Please log in to the admin panel to review and approve this account.
    '''

    html = f'''
    <html>
      <body style="font-family: sans-serif; line-height: 1.5; color: #333;">
        <h2 style="color: #4f46e5;">Pending Approval Notification</h2>
        <p>Hello {superadmin_name},</p>
        <p>A new user has registered and is pending approval:</p>
        <div style="background: #f9fafb; border: 1px solid #e5e7eb; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>Name:</strong> {new_user_name}</p>
          <p style="margin: 4px 0;"><strong>Email:</strong> {new_user_email}</p>
          <p style="margin: 4px 0;"><strong>Role:</strong> {new_user_role}</p>
        </div>
        <p>Please log in to the admin panel to review and approve this account.</p>
      </body>
    </html>
    '''
    _send_email(to_email, f"Pending Approval: New User Registered ({new_user_name})", text, html)
