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


def _resolve_device_id(api_key: str) -> tuple[str, str]:
    """Return (device_id, error_note). Uses TEXTBEE_DEVICE_ID or picks the first enabled device."""
    env_device = (os.environ.get('TEXTBEE_DEVICE_ID') or '').strip()
    if env_device:
        return env_device, ''
    try:
        resp = requests.get(
            f'{TEXTBEE_BASE_URL}/gateway/devices',
            headers={'x-api-key': api_key},
            timeout=6,
        )
        if 200 <= resp.status_code < 300:
            devices = resp.json().get('data') or []
            if not devices:
                return '', 'No Android device linked in TextBee account. Install the TextBee app and register your phone.'
            enabled = [d for d in devices if d.get('enabled', True)]
            chosen = enabled[0] if enabled else devices[0]
            if not chosen.get('enabled', True):
                return '', 'Your linked Android device is disabled in the TextBee app.'
            return str(chosen.get('_id') or chosen.get('id') or ''), ''
    except Exception as exc:
        logger.warning('TextBee device lookup skipped: %s', exc)
    return '', ''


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

    device_id, dev_err = _resolve_device_id(api_key)
    if dev_err:
        return False, dev_err

    payload = {
        'recipients': [recipient],
        'message': message,
    }
    if device_id:
        payload['deviceId'] = device_id

    sim_slot = (os.environ.get('TEXTBEE_SIM_SLOT') or '').strip()
    if sim_slot.isdigit():
        payload['simSlotIndex'] = int(sim_slot)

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
            data = {}
            try:
                data = resp.json().get('data') or {}
            except Exception:
                pass
            batch_id = data.get('smsBatchId')
            detail = f'Queued via TextBee (Batch {batch_id})' if batch_id else 'SMS queued via TextBee'
            return True, detail
        logger.warning('TextBee SMS failed (%s): %s', resp.status_code, resp.text[:200])
        return False, f'TextBee HTTP {resp.status_code}: {resp.text[:120]}'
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
