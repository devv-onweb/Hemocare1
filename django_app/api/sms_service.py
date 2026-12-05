import os
import re
import logging
import requests

logger = logging.getLogger(__name__)

TEXTBEE_BASE_URL = os.environ.get('TEXTBEE_BASE_URL', 'https://api.textbee.dev/api/v1').rstrip('/')


def normalize_phone_number(raw_phone: str) -> str:
    """Normalize local/Indian or international phone numbers into E.164 format."""
    if not raw_phone:
        return ''
    cleaned = re.sub(r'[\s\-\(\)]+', '', str(raw_phone).strip())
    if not cleaned:
        return ''
    if cleaned.startswith('+'):
        digits = '+' + re.sub(r'\D', '', cleaned[1:])
        return digits if len(digits) >= 8 else ''
    digits_only = re.sub(r'\D', '', cleaned)
    if len(digits_only) == 10:
        return f'+91{digits_only}'
    if len(digits_only) == 12 and digits_only.startswith('91'):
        return f'+{digits_only}'
    if len(digits_only) >= 8:
        return f'+{digits_only}'
    return ''


def send_sms(phone_number: str, message: str):
    """
    Send an SMS via TextBee (https://textbee.dev).
    Never raises — returns (ok: bool, detail: str).
    """
    api_key = (os.environ.get('TEXTBEE_API_KEY') or '').strip()
    if not api_key:
        return False, 'TEXTBEE_API_KEY not configured'

    recipient = normalize_phone_number(phone_number)
    if not recipient:
        return False, 'No valid recipient phone number'

    payload = {
        'recipients': [recipient],
        'message': message,
    }
    device_id = (os.environ.get('TEXTBEE_DEVICE_ID') or '').strip()
    if device_id:
        payload['deviceId'] = device_id

    try:
        resp = requests.post(
            f'{TEXTBEE_BASE_URL}/gateway/send-sms',
            headers={
                'x-api-key': api_key,
                'Content-Type': 'application/json',
            },
            json=payload,
            timeout=8,
        )
        if 200 <= resp.status_code < 300:
            return True, 'SMS queued via TextBee'
        logger.warning('TextBee SMS failed (%s): %s', resp.status_code, resp.text[:200])
        return False, f'TextBee returned HTTP {resp.status_code}'
    except Exception as exc:
        logger.warning('TextBee SMS request error: %s', exc)
        return False, str(exc)


def send_user_sms(user, message: str):
    """Send SMS to a Django user's saved phone number if available."""
    if not user:
        return False, 'No user'
    phone = getattr(user, 'phone', None)
    if not phone:
        return False, 'User has no phone number'
    return send_sms(phone, message)
