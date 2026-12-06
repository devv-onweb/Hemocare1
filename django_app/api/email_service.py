import logging
from django.conf import settings
from django.core.mail import send_mail

logger = logging.getLogger(__name__)


def is_smtp_configured() -> bool:
    return bool(
        getattr(settings, 'EMAIL_HOST', '')
        and getattr(settings, 'EMAIL_HOST_USER', '')
        and getattr(settings, 'EMAIL_HOST_PASSWORD', '')
    )


def send_email_message(to_email: str, subject: str, body: str):
    """
    Send an email using configured Gmail/SMTP settings.
    Never raises — returns (ok: bool, detail: str).
    """
    recipient = (to_email or '').strip()
    if not recipient or '@' not in recipient:
        return False, 'No valid recipient email address'

    if not is_smtp_configured():
        return False, 'EMAIL_HOST_USER or EMAIL_HOST_PASSWORD not configured'

    try:
        send_mail(
            subject=subject,
            message=body,
            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', settings.EMAIL_HOST_USER),
            recipient_list=[recipient],
            fail_silently=False,
        )
        return True, f'Email sent to {recipient}'
    except Exception as exc:
        logger.warning('Email send failed to %s: %s', recipient, exc)
        return False, str(exc)


def send_user_email(user, subject: str, body: str):
    """Send an email to a Django user's saved email address."""
    if not user:
        return False, 'No user'
    return send_email_message(getattr(user, 'email', ''), subject, body)
