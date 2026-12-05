import jwt
from datetime import datetime, timedelta
from functools import wraps
from django.conf import settings
from django.http import JsonResponse
from accounts.models import User

SECRET_KEY = getattr(settings, 'JWT_SECRET', 'hemocare-jwt-secret-key-python-2026')
ALGORITHM = 'HS256'

def generate_jwt_token(user):
    payload = {
        'id': str(user.id),
        'email': user.email,
        'role': user.role,
        'name': user.get_full_name() or user.username,
        'blood_group': user.blood_group,
        'exp': datetime.utcnow() + timedelta(days=7),
        'iat': datetime.utcnow(),
    }
    token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
    if isinstance(token, bytes):
        token = token.decode('utf-8')
    return token

def decode_jwt_token(token):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except Exception:
        return None

def get_user_from_request(request):
    auth_header = request.headers.get('Authorization') or request.META.get('HTTP_AUTHORIZATION')
    if not auth_header or not auth_header.startswith('Bearer '):
        return None
    token = auth_header.split(' ')[1].strip()
    payload = decode_jwt_token(token)
    if not payload:
        return None
    user_id = payload.get('id')
    try:
        return User.objects.get(id=user_id)
    except User.DoesNotExist:
        return None

def jwt_required(view_func):
    @wraps(view_func)
    def wrapped(request, *args, **kwargs):
        user = get_user_from_request(request)
        if not user:
            return JsonResponse({'success': False, 'message': 'Authentication required. Invalid or expired token.'}, status=401)
        request.user = user
        return view_func(request, *args, **kwargs)
    return wrapped

def optional_jwt(view_func):
    @wraps(view_func)
    def wrapped(request, *args, **kwargs):
        user = get_user_from_request(request)
        if user:
            request.user = user
        return view_func(request, *args, **kwargs)
    return wrapped
