import os
import logging
import requests
from django.conf import settings
from django.core.mail import send_mail

logger = logging.getLogger(__name__)


def _sender_email() -> str:
    return (
        os.environ.get('DEFAULT_FROM_EMAIL')
        or os.environ.get('EMAIL_HOST_USER')
        or getattr(settings, 'DEFAULT_FROM_EMAIL', '')
        or 'no-reply@hemocare.org'
    ).strip()


def is_email_configured() -> bool:
    if (os.environ.get('BREVO_API_KEY') or '').strip():
        return True
    if (os.environ.get('RESEND_API_KEY') or '').strip():
        return True
    if (os.environ.get('GMAIL_WEBHOOK_URL') or '').strip():
        return True
    return bool(
        getattr(settings, 'EMAIL_HOST', '')
        and getattr(settings, 'EMAIL_HOST_USER', '')
        and getattr(settings, 'EMAIL_HOST_PASSWORD', '')
    )


def send_email_message(to_email: str, subject: str, body: str):
    """
    Send an email over HTTPS (Brevo / Resend / Gmail Apps Script) for Render Free Tier,
    or fall back to Django SMTP when running locally / on paid servers.
    Never raises — returns (ok: bool, detail: str).
    """
    recipient = (to_email or '').strip()
    if not recipient or '@' not in recipient:
        return False, 'No valid recipient email address'

    # 1. Brevo HTTP API (Port 443 HTTPS — works on Render Free Tier, 300 emails/day free)
    brevo_key = (os.environ.get('BREVO_API_KEY') or '').strip()
    if brevo_key:
        sender = _sender_email()
        if '@' not in sender or sender.endswith('hemocare.org'):
            return False, 'Set EMAIL_HOST_USER (or DEFAULT_FROM_EMAIL) to your verified Brevo sender email.'
        try:
            resp = requests.post(
                'https://api.brevo.com/v3/smtp/email',
                headers={
                    'accept': 'application/json',
                    'api-key': brevo_key,
                    'content-type': 'application/json',
                },
                json={
                    'sender': {'name': 'Hemocare Portal', 'email': sender},
                    'to': [{'email': recipient}],
                    'subject': subject,
                    'textContent': body,
                },
                timeout=10,
            )
            if 200 <= resp.status_code < 300:
                return True, f'Email sent to {recipient} via Brevo'
            logger.warning('Brevo email failed (%s): %s', resp.status_code, resp.text[:200])
            return False, f'Brevo HTTP {resp.status_code}: {resp.text[:160]}'
        except Exception as exc:
            logger.warning('Brevo email request error: %s', exc)
            return False, str(exc)

    # 2. Resend HTTP API (Port 443 HTTPS)
    resend_key = (os.environ.get('RESEND_API_KEY') or '').strip()
    if resend_key:
        sender = (os.environ.get('RESEND_FROM_EMAIL') or 'Hemocare <onboarding@resend.dev>').strip()
        try:
            resp = requests.post(
                'https://api.resend.com/emails',
                headers={
                    'Authorization': f'Bearer {resend_key}',
                    'Content-Type': 'application/json',
                },
                json={
                    'from': sender,
                    'to': [recipient],
                    'subject': subject,
                    'text': body,
                },
                timeout=10,
            )
            if 200 <= resp.status_code < 300:
                return True, f'Email sent to {recipient} via Resend'
            return False, f'Resend HTTP {resp.status_code}: {resp.text[:160]}'
        except Exception as exc:
            return False, str(exc)

    # 3. Optional Google Apps Script HTTPS Gmail Webhook
    webhook_url = (os.environ.get('GMAIL_WEBHOOK_URL') or '').strip()
    if webhook_url:
        try:
            resp = requests.post(
                webhook_url,
                json={'to': recipient, 'subject': subject, 'body': body},
                timeout=10,
            )
            if 200 <= resp.status_code < 300:
                return True, f'Email sent to {recipient} via Gmail Webhook'
            return False, f'Gmail Webhook HTTP {resp.status_code}'
        except Exception as exc:
            return False, str(exc)

    # 4. Standard SMTP fallback (works locally or on paid Render instances; blocked on Render Free Tier)
    if not (getattr(settings, 'EMAIL_HOST', '') and getattr(settings, 'EMAIL_HOST_USER', '') and getattr(settings, 'EMAIL_HOST_PASSWORD', '')):
        return False, 'Email not configured. Add BREVO_API_KEY and EMAIL_HOST_USER in Render Environment.'

    try:
        send_mail(
            subject=subject,
            message=body,
            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', settings.EMAIL_HOST_USER),
            recipient_list=[recipient],
            fail_silently=False,
        )
        return True, f'Email sent to {recipient}'
    except OSError as exc:
        if getattr(exc, 'errno', None) == 101 or 'unreachable' in str(exc).lower() or 'timed out' in str(exc).lower():
            return False, (
                'Render Free Tier blocks outbound SMTP ports (587/465). '
                'Add a free BREVO_API_KEY (HTTPS port 443, 300 emails/day) in Render Environment.'
            )
        return False, str(exc)
    except Exception as exc:
        logger.warning('SMTP email send failed to %s: %s', recipient, exc)
        return False, str(exc)


def send_user_email(user, subject: str, body: str):
    """Send an email to a Django user's saved email address."""
    if not user:
        return False, 'No user'
    return send_email_message(getattr(user, 'email', ''), subject, body)
