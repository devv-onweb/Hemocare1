import json
import random
import hashlib
import uuid
from datetime import datetime, date, timedelta
from django.conf import settings
from django.core import signing
from django.core.mail import send_mail
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import check_password, make_password
from django.db import connection
from django.db.models import Q
from django.utils import timezone

from accounts.models import UserProfile
from pharmacy.models import Medicine as PharmacyMedicine, MedicineCategory
from bloodbank.models import BloodInventory, BloodCamp, BloodRequest, BloodUnit, Donation, sync_inventory_counts
from chatbot.models import ChatSession, ChatMessage

from .models import (
    DoctorEntity,
    UserPreferredDoctor,
    DoctorChatMessage,
    PatientMeeting,
    Notification,
    PatientReport,
    MedicineOrderRecord,
)
from .jwt_auth import (
    generate_jwt_token,
    jwt_required,
    optional_jwt,
    get_user_from_request,
)
from .report_analyzer import ReportAnalyzerService
from .email_service import send_user_email, send_email_message
from . import ml_engine

User = get_user_model()

def _resolve_hospital_name(user):
    if not user:
        return ''
    profile, _ = UserProfile.objects.get_or_create(user=user)
    if profile.hospital_name and profile.hospital_name.strip():
        return profile.hospital_name.strip()
    combined = f"{user.email or ''} {user.get_full_name() or ''}".lower()
    if 'aiims' in combined:
        profile.hospital_name = 'AIIMS New Delhi'
        profile.save(update_fields=['hospital_name'])
        return profile.hospital_name
    if user.role == 'HOSPITAL':
        fallback = user.get_full_name() or user.username or 'Partner Hospital'
        profile.hospital_name = fallback
        profile.save(update_fields=['hospital_name'])
        return profile.hospital_name
    return ''


def _hospital_tokens(name):
    import re
    stop = {
        'hospital', 'hospitals', 'medical', 'center', 'centre', 'clinic',
        'institute', 'research', 'super', 'specialty', 'speciality',
        'emergency', 'coordinator', 'blood', 'bank', 'new', 'city',
        'the', 'and', 'of', 'for', 'in',
    }
    return {t for t in re.findall(r'[a-z0-9]+', (name or '').lower()) if len(t) > 1 and t not in stop}


def _hospital_matches(user_hospital, target_hospital):
    if not user_hospital or not target_hospital:
        return False
    u = user_hospital.strip().lower()
    t = target_hospital.strip().lower()
    if u == t or u in t or t in u:
        return True
    ut = _hospital_tokens(u)
    tt = _hospital_tokens(t)
    return bool(ut and tt and (ut & tt))


def format_user_profile(user):
    profile, _ = UserProfile.objects.get_or_create(user=user)
    pref_link = UserPreferredDoctor.objects.filter(user=user).select_related('doctor').first()
    pref_doc = pref_link.doctor.to_dict() if pref_link else None

    # Calculate BMI
    bmi = profile.calculate_bmi() if hasattr(profile, 'calculate_bmi') else profile.bmi

    return {
        'id': str(profile.id),
        'user_id': str(user.id),
        'fullName': user.get_full_name() or user.username,
        'full_name': user.get_full_name() or user.username,
        'hospitalName': _resolve_hospital_name(user),
        'hospital_name': _resolve_hospital_name(user),
        'gstNumber': profile.gst_number or '',
        'gst_number': profile.gst_number or '',
        'hospitalSpecialization': profile.hospital_specialization or '',
        'hospital_specialization': profile.hospital_specialization or '',
        'dob': profile.dob.strftime('%Y-%m-%d') if profile.dob else None,
        'gender': profile.gender or 'MALE',
        'weightKg': profile.weight_kg or 70.0,
        'weight_kg': profile.weight_kg or 70.0,
        'heightCm': profile.height_cm or 175.0,
        'height_cm': profile.height_cm or 175.0,
        'bmi': bmi or 22.86,
        'bloodGroup': user.blood_group or 'O_POS',
        'blood_group': user.blood_group or 'O_POS',
        'city': user.city or 'Pune',
        'address': profile.address or 'Pune, Maharashtra',
        'emergencyContact': profile.emergency_contact or '+91 98220 11223',
        'emergency_contact': profile.emergency_contact or '+91 98220 11223',
        'conditions': profile.existing_conditions or 'None',
        'allergies': profile.allergies or 'None',
        'preferred_doctor_id': str(pref_link.doctor.id) if pref_link else None,
        'preferred_doctor': pref_doc,
        'created_at': profile.created_at.isoformat(),
        'updated_at': profile.updated_at.isoformat(),
    }

def format_user_data(user):
    return {
        'id': str(user.id),
        'name': user.get_full_name() or user.username,
        'email': user.email,
        'role': user.role,
        'is_superuser': bool(user.is_superuser),
        'is_staff': bool(user.is_staff),
        'last_login': user.last_login.isoformat() if user.last_login else None,
        'phone': user.phone or '+91 98220 00000',
        'blood_group': user.blood_group or 'O_POS',
        'profile': format_user_profile(user),
        'created_at': user.created_at.isoformat(),
        'updated_at': user.updated_at.isoformat(),
    }


# =====================================================================
# 1. HEALTH CHECKS
# =====================================================================
def health_check(request):
    return JsonResponse({
        'status': 'ok',
        'message': 'Hemocare Management System Python API is online and operational.',
        'database': connection.vendor,
        'timestamp': datetime.utcnow().isoformat(),
    })


# =====================================================================
# 2. AUTHENTICATION (Register, Login, Me, Profile)
# =====================================================================
@csrf_exempt
def auth_register(request):
    if request.method != 'POST':
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        body = request.POST.dict()

    hospital_name = (body.get('hospitalName') or body.get('hospital_name') or '').strip()
    gst_number = (body.get('gstNumber') or body.get('gst_number') or '').strip()
    hospital_specialization = (
        body.get('hospitalSpecialization') or body.get('hospital_specialization') or ''
    ).strip()
    full_name = (body.get('fullName') or body.get('name') or hospital_name or '').strip()
    email = (body.get('email') or '').strip().lower()
    password = body.get('password') or ''
    phone = (body.get('phone') or '').strip()
    raw_role = (body.get('role') or 'PATIENT').strip().upper()
    role = 'HOSPITAL' if raw_role == 'HOSPITAL' else ('DONOR' if raw_role == 'DONOR' else 'PATIENT')
    blood_group = body.get('bloodGroup') or body.get('blood_group') or 'O_POS'

    if not full_name:
        msg = 'Hospital name is required.' if role == 'HOSPITAL' else 'Full name is required.'
        return JsonResponse({'success': False, 'message': msg}, status=400)
    if not email or '@' not in email:
        return JsonResponse({'success': False, 'message': 'Valid email is required.'}, status=400)
    if not password or len(password) < 6:
        return JsonResponse({'success': False, 'message': 'Password must be at least 6 characters.'}, status=400)

    # Normalize blood group
    bg_map = {
        'A+': 'A_POS', 'A-': 'A_NEG', 'B+': 'B_POS', 'B-': 'B_NEG',
        'AB+': 'AB_POS', 'AB-': 'AB_NEG', 'O+': 'O_POS', 'O-': 'O_NEG',
    }
    blood_group = bg_map.get(blood_group, blood_group)

    if User.objects.filter(email=email).exists():
        return JsonResponse({'success': False, 'message': 'An account with this email already exists.'}, status=400)

    # Generate unique username
    base_username = email.split('@')[0]
    username = base_username
    counter = 1
    while User.objects.filter(username=username).exists():
        username = f"{base_username}_{counter}"
        counter += 1

    # Split name into first and last
    name_parts = full_name.split(' ', 1)
    first_name = name_parts[0]
    last_name = name_parts[1] if len(name_parts) > 1 else ''

    user = User.objects.create(
        username=username,
        email=email,
        first_name=first_name,
        last_name=last_name,
        role=role,
        phone=phone,
        blood_group=blood_group,
        city=body.get('city') or 'Pune',
    )
    user.set_password(password)
    user.last_login = timezone.now()
    user.save()

    # User profile fields
    weight_kg = body.get('weightKg') or body.get('weight_kg')
    height_cm = body.get('heightCm') or body.get('height_cm')
    dob_val = body.get('dob')
    parsed_dob = None
    if dob_val:
        try:
            parsed_dob = datetime.strptime(str(dob_val)[:10], '%Y-%m-%d').date()
        except Exception:
            pass

    profile = UserProfile.objects.create(
        user=user,
        hospital_name=hospital_name or (full_name if role == 'HOSPITAL' else ''),
        gst_number=gst_number,
        hospital_specialization=hospital_specialization,
        dob=parsed_dob,
        gender=body.get('gender') or ('OTHER' if role == 'HOSPITAL' else 'MALE'),
        weight_kg=float(weight_kg) if weight_kg else (None if role == 'HOSPITAL' else 70.0),
        height_cm=float(height_cm) if height_cm else (None if role == 'HOSPITAL' else 175.0),
        address=body.get('address') or 'Pune, Maharashtra',
        emergency_contact=body.get('emergencyContact') or body.get('emergency_contact') or phone,
        existing_conditions=body.get('conditions') or '',
        allergies=body.get('allergies') or '',
    )

    # Welcome notification
    Notification.objects.create(
        patient=user,
        type='health_tip',
        title='Welcome to Hemocare Health Network',
        message=f'Hello {full_name}! Your profile has been created. Keep your clinical details updated and monitor blood availability directly from your dashboard.',
    )

    token = generate_jwt_token(user)
    return JsonResponse({
        'success': True,
        'message': 'User registered successfully with profile.',
        'token': token,
        'user': format_user_data(user),
    }, status=201)


@csrf_exempt
def auth_login(request):
    if request.method != 'POST':
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        body = request.POST.dict()

    email = (body.get('email') or '').strip().lower()
    password = body.get('password') or ''

    if not email or not password:
        return JsonResponse({'success': False, 'message': 'Email and password are required.'}, status=400)

    user = User.objects.filter(email__iexact=email).first()
    if not user:
        # Fallback check by username
        user = User.objects.filter(username__iexact=email).first()

    if not user or not user.check_password(password):
        return JsonResponse({'success': False, 'message': 'Invalid email address or password.'}, status=401)
    if not user.is_active:
        return JsonResponse({'success': False, 'message': 'This account is suspended. Contact System Admin.'}, status=403)

    user.last_login = timezone.now()
    user.save(update_fields=['last_login'])

    token = generate_jwt_token(user)
    return JsonResponse({
        'success': True,
        'message': 'Login successful.',
        'token': token,
        'user': format_user_data(user),
    })


@csrf_exempt
@jwt_required
def auth_me(request):
    return JsonResponse({
        'success': True,
        'user': format_user_data(request.user),
    })


def _make_reset_token(user):
    pw_fp = hashlib.sha256(user.password.encode('utf-8')).hexdigest()[:12]
    signer = signing.TimestampSigner(salt='hemocare-password-reset')
    return signer.sign_object({'uid': user.id, 'fp': pw_fp})


def _verify_reset_token(token, max_age=900):
    signer = signing.TimestampSigner(salt='hemocare-password-reset')
    payload = signer.unsign_object(token, max_age=max_age)
    user = User.objects.filter(id=payload.get('uid')).first()
    if not user:
        return None
    expected_fp = hashlib.sha256(user.password.encode('utf-8')).hexdigest()[:12]
    if payload.get('fp') != expected_fp:
        return None
    return user


@csrf_exempt
@jwt_required
def auth_change_password(request):
    if request.method not in ['POST', 'PUT']:
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        body = request.POST.dict()

    current_password = body.get('currentPassword') or body.get('current_password') or ''
    new_password = body.get('newPassword') or body.get('new_password') or ''
    confirm_password = body.get('confirmPassword') or body.get('confirm_password')

    if not current_password or not new_password:
        return JsonResponse({'success': False, 'message': 'Current and new passwords are required.'}, status=400)

    if not request.user.check_password(current_password):
        return JsonResponse({'success': False, 'message': 'Current password is incorrect.'}, status=400)

    if len(new_password) < 6:
        return JsonResponse({'success': False, 'message': 'New password must be at least 6 characters.'}, status=400)

    if confirm_password is not None and new_password != confirm_password:
        return JsonResponse({'success': False, 'message': 'New passwords do not match.'}, status=400)

    request.user.set_password(new_password)
    request.user.save()

    return JsonResponse({
        'success': True,
        'message': 'Password changed successfully.',
    })


@csrf_exempt
def auth_forgot_password(request):
    if request.method != 'POST':
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        body = request.POST.dict()

    identifier = (body.get('identifier') or body.get('email') or body.get('username') or '').strip()
    if not identifier:
        return JsonResponse({'success': False, 'message': 'Please enter your email address or username.'}, status=400)

    user = User.objects.filter(email__iexact=identifier).first() or User.objects.filter(username__iexact=identifier).first()
    if not user:
        return JsonResponse({'success': False, 'message': 'No account found with that email or username.'}, status=404)

    token = _make_reset_token(user)
    email_sent, _ = send_user_email(
        user,
        'Hemocare Password Reset Token',
        (
            f'Hello {user.first_name or user.username},\n\n'
            f'Use this one-time 15-minute reset token to set a new password on Hemocare:\n\n'
            f'{token}\n\n'
            f'If you did not request this, you can safely ignore this email.'
        ),
    )

    raw_email = user.email or user.username
    if '@' in raw_email:
        local, domain = raw_email.split('@', 1)
        masked = f"{local[:2]}***@{domain}"
    else:
        masked = f"{raw_email[:2]}***"

    response_data = {
        'success': True,
        'message': (
            f'Reset instructions sent to {masked}.'
            if email_sent
            else f'One-time 15-minute reset token generated for {masked}.'
        ),
        'maskedAccount': masked,
        'deliveryMode': 'email' if email_sent else 'preview',
    }
    if not email_sent:
        response_data['resetToken'] = token

    return JsonResponse(response_data)


@csrf_exempt
def auth_reset_password(request):
    if request.method != 'POST':
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        body = request.POST.dict()

    token = (body.get('token') or '').strip()
    new_password = body.get('newPassword') or body.get('new_password') or ''
    confirm_password = body.get('confirmPassword') or body.get('confirm_password')

    if not token or not new_password:
        return JsonResponse({'success': False, 'message': 'Reset token and new password are required.'}, status=400)

    if len(new_password) < 6:
        return JsonResponse({'success': False, 'message': 'New password must be at least 6 characters.'}, status=400)

    if confirm_password is not None and new_password != confirm_password:
        return JsonResponse({'success': False, 'message': 'Passwords do not match.'}, status=400)

    try:
        user = _verify_reset_token(token)
    except signing.SignatureExpired:
        return JsonResponse({'success': False, 'message': 'Reset token has expired. Please request a new one.'}, status=400)
    except Exception:
        user = None

    if not user:
        return JsonResponse({'success': False, 'message': 'Invalid or already used reset token.'}, status=400)

    user.set_password(new_password)
    user.save()

    return JsonResponse({
        'success': True,
        'message': 'Password reset successful. You can now sign in with your new password.',
    })


@csrf_exempt
@jwt_required
def auth_profile_update(request):
    if request.method not in ['PUT', 'POST']:
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        body = request.POST.dict()

    user = request.user
    if body.get('name') or body.get('fullName'):
        full_name = body.get('name') or body.get('fullName')
        parts = full_name.split(' ', 1)
        user.first_name = parts[0]
        user.last_name = parts[1] if len(parts) > 1 else ''

    if body.get('email'):
        new_email = body.get('email').strip().lower()
        if '@' not in new_email:
            return JsonResponse({'success': False, 'message': 'Please provide a valid email address.'}, status=400)
        if User.objects.filter(email__iexact=new_email).exclude(id=user.id).exists():
            return JsonResponse({'success': False, 'message': 'Another account already uses that email address.'}, status=400)
        user.email = new_email
    if body.get('phone'):
        user.phone = body.get('phone').strip()
    if body.get('city'):
        user.city = body.get('city').strip()
    if body.get('bloodGroup') or body.get('blood_group'):
        bg = body.get('bloodGroup') or body.get('blood_group')
        user.blood_group = bg.strip()
    user.save()

    profile, _ = UserProfile.objects.get_or_create(user=user)
    if 'gender' in body:
        profile.gender = body.get('gender')
    if 'weightKg' in body or 'weight_kg' in body:
        w = body.get('weightKg') or body.get('weight_kg')
        try:
            profile.weight_kg = float(w)
        except Exception:
            pass
    if 'heightCm' in body or 'height_cm' in body:
        h = body.get('heightCm') or body.get('height_cm')
        try:
            profile.height_cm = float(h)
        except Exception:
            pass
    if 'address' in body:
        profile.address = body.get('address')
    if 'emergencyContact' in body or 'emergency_contact' in body:
        profile.emergency_contact = body.get('emergencyContact') or body.get('emergency_contact')
    if 'conditions' in body or 'existing_conditions' in body:
        profile.existing_conditions = body.get('conditions') or body.get('existing_conditions')
    if 'allergies' in body:
        profile.allergies = body.get('allergies')

    profile.save()

    return JsonResponse({
        'success': True,
        'message': 'Profile updated successfully.',
        'user': format_user_data(user),
        'profile': format_user_profile(user),
    })


# =====================================================================
# 3. PATIENT PROFILE (GET, PUT)
# =====================================================================
@csrf_exempt
@jwt_required
def patient_profile_view(request):
    if request.method == 'GET':
        return JsonResponse({
            'success': True,
            'user': format_user_data(request.user),
            'profile': format_user_profile(request.user),
        })
    elif request.method in ['PUT', 'POST']:
        return auth_profile_update(request)
    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


# =====================================================================
# 4. MEDICINES & ORDERS
# =====================================================================
def patient_medicines_list(request):
    category = request.GET.get('category', 'ALL')
    search = request.GET.get('search', '').strip()

    qs = PharmacyMedicine.objects.all()
    if category and category != 'ALL':
        qs = qs.filter(category__name__iexact=category)
    if search:
        qs = qs.filter(Q(name__icontains=search) | Q(description__icontains=search))

    fallback_img = 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=300'
    medicines_data = []
    for m in qs:
        medicines_data.append({
            'id': str(m.id),
            'name': m.name,
            'description': m.description,
            'price': float(m.price),
            'stock': m.stock_quantity,
            'category': m.category.name if m.category else 'General',
            'imageUrl': m.image.url if m.image else fallback_img,
        })

    return JsonResponse({
        'success': True,
        'count': len(medicines_data),
        'medicines': medicines_data,
    })


@csrf_exempt
@jwt_required
def patient_place_order(request):
    if request.method != 'POST':
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        body = request.POST.dict()

    items = body.get('items', [])
    delivery_address = (body.get('deliveryAddress') or '').strip()
    total_amount = body.get('totalAmount')

    if not items or not isinstance(items, list):
        return JsonResponse({'success': False, 'message': 'Order must contain at least one item.'}, status=400)
    if not delivery_address:
        return JsonResponse({'success': False, 'message': 'Delivery address is required.'}, status=400)

    calculated_total = sum((float(it.get('price', 0)) * int(it.get('quantity', 1))) for it in items)
    final_amount = float(total_amount) if total_amount is not None else calculated_total

    order = MedicineOrderRecord.objects.create(
        patient=request.user,
        items=items,
        total_amount=final_amount,
        status='Placed',
        delivery_address=delivery_address,
    )

    # Create notification
    Notification.objects.create(
        patient=request.user,
        type='order_status',
        title=f'Medicine Order Placed (ID: #{order.id})',
        message=f'Your order for {len(items)} item(s) totaling ₹{final_amount:.2f} has been verified and placed. Scheduled for cold-chain dispatch.',
    )
    send_user_email(
        request.user,
        f'Hemocare Pharmacy: Order #{order.id} Confirmed',
        f'Hello {request.user.get_full_name() or request.user.username},\n\nYour medicine order #{order.id} ({len(items)} item(s), total Rs.{final_amount:.2f}) has been placed for cold-chain delivery to:\n{delivery_address}',
    )

    return JsonResponse({
        'success': True,
        'message': 'Medicine order placed successfully.',
        'order': order.to_dict(),
    }, status=201)


@csrf_exempt
@jwt_required
def patient_orders_list(request):
    orders = MedicineOrderRecord.objects.filter(patient=request.user).order_by('-created_at')
    return JsonResponse({
        'success': True,
        'orders': [o.to_dict() for o in orders],
    })


# =====================================================================
# 5. DOCTORS, PREFERRED DOCTOR & MESSAGES
# =====================================================================
def _get_or_create_doctor_entity(user):
    """Resolve or create the DoctorEntity linked to a DOCTOR User account."""
    doc = DoctorEntity.objects.filter(user=user).first()
    if doc:
        return doc
    if user.email:
        doc = DoctorEntity.objects.filter(email__iexact=user.email).first()
        if doc:
            doc.user = user
            doc.save(update_fields=['user'])
            return doc

    c_doc = getattr(user, 'doctor_profile', None)
    full_name = user.get_full_name() or user.username
    if not full_name.lower().startswith('dr.'):
        full_name = f"Dr. {full_name}"

    return DoctorEntity.objects.create(
        user=user,
        name=full_name,
        specialty=c_doc.get_specialty_display() if c_doc else 'Hematology & General Medicine',
        hospital_name=c_doc.hospital_name if c_doc else 'Hemocare Clinical Center, Pune',
        city=user.city or 'Pune',
        phone=user.phone or '+91-98221-44556',
        email=user.email or f'{user.username}@hemocare.org',
        qualification=c_doc.qualification if c_doc else 'MBBS, MD',
        experience_yrs=c_doc.experience_years if c_doc else 10,
        avatar_url='https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300',
        is_available=c_doc.is_available_today if c_doc else True,
    )


def _sync_doctor_users():
    """Ensure every DOCTOR account has a DoctorEntity visible to patients."""
    for u in User.objects.filter(role='DOCTOR'):
        _get_or_create_doctor_entity(u)


def patient_doctors_list(request):
    _sync_doctor_users()
    city = request.GET.get('city')
    search = request.GET.get('search')
    user = get_user_from_request(request)

    pref_link = UserPreferredDoctor.objects.filter(user=user).first() if user else None
    preferred_id = str(pref_link.doctor.id) if pref_link else None

    qs = DoctorEntity.objects.all()
    if city and city != 'ALL':
        qs = qs.filter(city__iexact=city)
    if search:
        qs = qs.filter(Q(name__icontains=search) | Q(specialty__icontains=search) | Q(hospital_name__icontains=search))

    doctors = [d.to_dict(preferred_id) for d in qs]
    return JsonResponse({
        'success': True,
        'count': len(doctors),
        'doctors': doctors,
        'city': city or 'Pune',
    })


@csrf_exempt
@jwt_required
def patient_prefer_doctor(request, doctor_id):
    if request.method != 'POST':
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
    doctor = DoctorEntity.objects.filter(id=doctor_id).first()
    if not doctor:
        return JsonResponse({'success': False, 'message': 'Doctor not found.'}, status=404)

    UserPreferredDoctor.objects.update_or_create(
        user=request.user,
        defaults={'doctor': doctor}
    )
    return JsonResponse({
        'success': True,
        'message': f'{doctor.name} has been set as your preferred specialist.',
    })


@csrf_exempt
@jwt_required
def patient_doctor_messages(request, doctor_id):
    doctor = DoctorEntity.objects.filter(id=doctor_id).first()
    if not doctor:
        return JsonResponse({'success': False, 'message': 'Doctor not found.'}, status=404)

    if request.method == 'GET':
        msgs = DoctorChatMessage.objects.filter(user=request.user, doctor=doctor).order_by('created_at')
        return JsonResponse({
            'success': True,
            'messages': [m.to_dict() for m in msgs],
        })

    elif request.method == 'POST':
        try:
            body = json.loads(request.body.decode('utf-8'))
        except Exception:
            body = request.POST.dict()

        message_text = (body.get('message') or '').strip()
        if not message_text:
            return JsonResponse({'success': False, 'message': 'Message cannot be empty.'}, status=400)

        # 1. Save user's message
        user_msg = DoctorChatMessage.objects.create(
            user=request.user,
            doctor=doctor,
            sender='USER',
            message=message_text,
        )

        # Real doctor accounts reply personally from the Doctor Dashboard.
        if doctor.user_id:
            send_email_message(
                doctor.email or (doctor.user.email if doctor.user else ''),
                f'Hemocare: New Patient Message from {request.user.get_full_name() or request.user.username}',
                f'You received a new consultation message on Hemocare:\n\n"{message_text}"\n\nReply from your Doctor Portal: Patient Chats.',
            )
            return JsonResponse({
                'success': True,
                'message': user_msg.to_dict(),
            }, status=201)

        # 2. Fallback simulated reply for directory-only doctors without login accounts
        greetings = [
            f"Hello {request.user.first_name or 'there'}, Dr. {doctor.name.split()[-1]} here. ",
            f"Thank you for reaching out. This is Dr. {doctor.name.split()[-1]}. ",
            f"Greetings. I have received your clinical query. ",
        ]
        advice_pool = [
            "Based on your inquiry, please ensure your recent CBC and pathology panels are uploaded. If experiencing fatigue or dizziness, maintain adequate hydration.",
            "I have noted your symptoms. We can review this in depth during our next teleconsultation session. Please avoid strenuous exercise until we evaluate your blood count.",
            "Thank you for the update. If you need a prescription refill or blood product requisition, submit the requisition through the portal and our hospital team will coordinate dispatch.",
            "Noted. Please continue taking your prescribed hematinics as directed and monitor your blood pressure and resting pulse.",
        ]
        reply_content = random.choice(greetings) + random.choice(advice_pool)

        doc_reply = DoctorChatMessage.objects.create(
            user=request.user,
            doctor=doctor,
            sender='DOCTOR',
            message=reply_content,
        )

        return JsonResponse({
            'success': True,
            'message': user_msg.to_dict(),
            'reply': doc_reply.to_dict(),
        }, status=201)

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


# =====================================================================
# 6. PATIENT MEETINGS / APPOINTMENTS
# =====================================================================
@csrf_exempt
@jwt_required
def patient_meetings(request):
    if request.method == 'GET':
        meetings = PatientMeeting.objects.filter(patient=request.user).select_related('doctor').order_by('-scheduled_at')
        return JsonResponse({
            'success': True,
            'meetings': [m.to_dict() for m in meetings],
        })

    elif request.method == 'POST':
        try:
            body = json.loads(request.body.decode('utf-8'))
        except Exception:
            body = request.POST.dict()

        doctor_id = body.get('doctorId')
        scheduled_at_str = body.get('scheduledAt')
        mode = body.get('mode', 'VIDEO')
        notes = body.get('notes', '')

        doctor = DoctorEntity.objects.filter(id=doctor_id).first()
        if not doctor:
            return JsonResponse({'success': False, 'message': 'Selected doctor was not found.'}, status=404)
        if not doctor.is_available:
            return JsonResponse({'success': False, 'message': f'{doctor.name} is currently unavailable for new appointments.'}, status=400)

        try:
            scheduled_at = datetime.fromisoformat(scheduled_at_str.replace('Z', '+00:00'))
        except Exception:
            scheduled_at = datetime.utcnow()

        meeting = PatientMeeting.objects.create(
            patient=request.user,
            doctor=doctor,
            scheduled_at=scheduled_at,
            mode=mode,
            notes=notes,
            join_link=f'https://meet.google.com/hmo-{random.randint(100, 999)}-care',
        )

        # Create meeting reminder notification
        Notification.objects.create(
            patient=request.user,
            type='meeting_reminder',
            title=f'Consultation Scheduled with {doctor.name}',
            message=f'Your {mode} consultation is scheduled for {scheduled_at.strftime("%b %d, %Y at %I:%M %p")}. You can join directly from your meetings tab.',
        )
        send_user_email(
            request.user,
            f'Hemocare Consultation Booked with {doctor.name}',
            f'Hello {request.user.get_full_name() or request.user.username},\n\nYour {mode} consultation with {doctor.name} ({doctor.specialty}) is booked for {scheduled_at.strftime("%d %b %Y at %I:%M %p")}.\n\nNotes: {notes or "None"}',
        )
        if doctor.email:
            send_email_message(
                doctor.email,
                f'Hemocare: New {mode} Appointment Request',
                f'Patient {request.user.get_full_name() or request.user.username} requested a {mode} consultation for {scheduled_at.strftime("%d %b %Y at %I:%M %p")}. Accept or review it in your Doctor Portal.',
            )

        return JsonResponse({
            'success': True,
            'message': 'Consultation booked successfully.',
            'meeting': meeting.to_dict(),
        }, status=201)

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


# =====================================================================
# 7. BLOOD DONATION CAMPS
# =====================================================================
def patient_camps_list(request):
    camps = BloodCamp.objects.all().order_by('date')
    data = []
    for c in camps:
        data.append({
            'id': str(c.id),
            'name': c.name,
            'city': c.city,
            'address': c.address,
            'date': c.date.strftime('%Y-%m-%d'),
            'time': f"{c.start_time} - {c.end_time}",
            'organizer': c.organizer,
            'contact': c.contact,
        })
    return JsonResponse({
        'success': True,
        'camps': data,
    })


# =====================================================================
# 8. NOTIFICATIONS
# =====================================================================
@csrf_exempt
@jwt_required
def patient_notifications_list(request):
    if request.method == 'GET':
        notifs = Notification.objects.filter(patient=request.user).order_by('-created_at')
        unread = notifs.filter(read=False).count()
        return JsonResponse({
            'success': True,
            'notifications': [n.to_dict() for n in notifs],
            'unreadCount': unread,
        })
    elif request.method == 'DELETE':
        Notification.objects.filter(patient=request.user).delete()
        return JsonResponse({'success': True, 'message': 'All notifications cleared.'})

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


@csrf_exempt
@jwt_required
def patient_notification_read(request, notif_id):
    Notification.objects.filter(patient=request.user, id=notif_id).update(read=True)
    return JsonResponse({'success': True, 'message': 'Marked as read.'})


@csrf_exempt
@jwt_required
def patient_notifications_read_all(request):
    Notification.objects.filter(patient=request.user).update(read=True)
    return JsonResponse({'success': True, 'message': 'All notifications marked as read.'})


@csrf_exempt
@jwt_required
def patient_notification_delete(request, notif_id):
    Notification.objects.filter(patient=request.user, id=notif_id).delete()
    return JsonResponse({'success': True, 'message': 'Notification deleted.'})


@csrf_exempt
@jwt_required
def patient_notification_generate_tip(request):
    tips = [
        ("Hydration & Hemoglobin", "Drinking 2.5-3 liters of water daily helps maintain optimal plasma volume and cardiovascular oxygen delivery."),
        ("Iron-Rich Nutrition", "Pair iron-rich foods (spinach, lentils, dates) with Vitamin C (citrus, amla) for enhanced intestinal iron absorption."),
        ("Post-Donation Recovery", "After donating blood, avoid strenuous physical exertion for 24 hours and stay well-hydrated to allow rapid RBC replenishment."),
        ("Cold-Chain Medicine Storage", "Always verify that refrigerated hematology injections remain between 2°C and 8°C during transit."),
        ("Routine CBC Screening", "A Complete Blood Count every 6 months detects latent iron-deficiency anemia or platelet fluctuations early."),
    ]
    title, msg = random.choice(tips)
    notif = Notification.objects.create(
        patient=request.user,
        type='health_tip',
        title=title,
        message=msg,
    )
    return JsonResponse({
        'success': True,
        'notification': notif.to_dict(),
    })


# =====================================================================
# 9. PATHOLOGY REPORTS & AI ANALYSIS
# =====================================================================
@csrf_exempt
@jwt_required
def patient_reports_list(request):
    if request.method == 'GET':
        reports = PatientReport.objects.filter(user=request.user).order_by('-created_at')
        return JsonResponse({
            'success': True,
            'reports': [r.to_dict() for r in reports],
        })

    elif request.method == 'POST':
        uploaded_file = request.FILES.get('file') or request.FILES.get('report') or request.FILES.get('document')
        title = request.POST.get('title') or request.POST.get('fileName')

        if not uploaded_file:
            # Check if json body text
            try:
                body = json.loads(request.body.decode('utf-8'))
                raw_text = body.get('text', '')
                file_name = body.get('fileName', 'Clinical_Report.txt')
                file_size = len(raw_text)
                file_type = 'text/plain'
            except Exception:
                return JsonResponse({'success': False, 'message': 'No report file was provided in the upload.'}, status=400)
        else:
            file_name = uploaded_file.name
            file_size = uploaded_file.size
            file_type = uploaded_file.content_type
            raw_text = ReportAnalyzerService.extract_text(uploaded_file, file_name)

        if not title:
            title = file_name

        # Perform AI clinical analysis
        analysis = ReportAnalyzerService.analyze_report(
            raw_text=raw_text,
            file_name=file_name,
            blood_group=request.user.blood_group,
        )

        report = PatientReport.objects.create(
            user=request.user,
            file=uploaded_file if uploaded_file else None,
            file_name=title,
            file_type=file_type,
            file_size=file_size,
            extracted_text=raw_text[:2000] if raw_text else None,
            summary=analysis['summary'],
            abnormal_values=analysis['abnormalValues'],
            risk_flags=analysis['riskFlags'],
            suggested_step=analysis['suggestedStep'],
            is_flagged=analysis['isFlagged'],
        )

        # If abnormal or critical, create notification alert
        if analysis['isFlagged']:
            Notification.objects.create(
                patient=request.user,
                type='test_due',
                title=f'Report Alert: {title}',
                message=f'AI analysis detected flagged parameters in {title}. Please review the findings and consult your specialist.',
            )

        return JsonResponse({
            'success': True,
            'message': 'Report uploaded and analyzed successfully.',
            'report': report.to_dict(),
        }, status=201)

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


@csrf_exempt
@jwt_required
def patient_report_delete(request, report_id):
    report = PatientReport.objects.filter(user=request.user, id=report_id).first()
    if not report:
        return JsonResponse({'success': False, 'message': 'Report not found.'}, status=404)
    report.delete()
    return JsonResponse({'success': True, 'message': 'Report deleted successfully.'})


# =====================================================================
# 10. AI HEALTH CHATBOT
# =====================================================================
@csrf_exempt
@optional_jwt
def chatbot_message_view(request):
    if request.method != 'POST':
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        body = request.POST.dict()

    prompt = (body.get('message') or body.get('prompt') or '').strip()
    if not prompt:
        return JsonResponse({'success': False, 'message': 'Prompt message is required.'}, status=400)

    lower = prompt.lower()
    user = getattr(request, 'user', None)

    # Deterministic Clinical Triage Knowledge Engine (Emergency check always first)
    if any(k in lower for k in ['chest pain', 'shortness of breath', 'severe bleeding', 'unconscious', 'fainting']):
        reply = (
            "🚨 CRITICAL EMERGENCY ALERT: The symptoms you described (chest pain, acute breathlessness, or severe hemorrhage) "
            "require IMMEDIATE emergency medical intervention. Call emergency services (108 / 112 in India) or report to the nearest "
            "hospital casualty trauma unit immediately. Do not attempt self-medication."
        )
        ml_used, ml_predicted_class, ml_confidence = False, None, None
    else:
        ml_pred, ml_conf = ml_engine.predict_symptom_intent(prompt)
        # Trigger threshold 0.15 chosen empirically: gibberish peaks at 0.101,
        # real symptoms start at 0.212 (see diagnose_trigger.py output).
        # Random baseline for 24 classes is 0.042, so 0.15 is ~3.5x baseline.
        if ml_pred is not None and ml_conf is not None and ml_conf > 0.15:
            reply = (
                f"Possible condition: {ml_pred}. "
                "This is a preliminary assessment, not a diagnosis. "
                "Please consult a doctor."
            )
            ml_used = True
            ml_predicted_class = ml_pred
            ml_confidence = float(ml_conf)
        else:
            if any(k in lower for k in ['anemia', 'hemoglobin', 'hb', 'iron', 'fatigue', 'tired']):
                reply = (
                    "🩸 Clinical Anemia & Hemoglobin Guidance:\n"
                    "Normal hemoglobin ranges are 13.0 - 17.5 g/dL for adult males and 12.0 - 15.5 g/dL for adult females.\n"
                    "Key recommendations:\n"
                    "1. Upload your Complete Blood Count (CBC) in the 'Lab Reports' section for automated telemetry parsing.\n"
                    "2. Consume iron-rich foods (spinach, jaggery, beetroot, legumes) paired with Vitamin C.\n"
                    "3. If your hemoglobin is under 10.0 g/dL, schedule an appointment with one of our attending Hematologists."
                )
            elif any(k in lower for k in ['donate', 'donation', 'eligible', 'camp', 'donor']):
                reply = (
                    "❤️ Blood Donation Eligibility Guidelines:\n"
                    "• Age: 18 – 65 years\n"
                    "• Weight: Minimum 50 kg\n"
                    "• Hemoglobin: Minimum 12.5 g/dL\n"
                    "• Cooldown interval: 56 days (whole blood) between donations.\n"
                    "Check our 'Camps' tab to find verified upcoming blood donation drives across Pune and register today!"
                )
            elif any(k in lower for k in ['universal donor', 'universal recipient', 'blood group', 'compatibility', 'rh factor']):
                reply = (
                    "🔬 Blood Compatibility Matrix:\n"
                    "• O-Negative (O-) is the Universal Red Blood Cell Donor.\n"
                    "• AB-Positive (AB+) is the Universal Red Blood Cell Recipient.\n"
                    "Our Emergency Command Center uses deterministic mathematical matching to ensure 100% zero-error cross-matching."
                )
            elif any(k in lower for k in ['medicine', 'pharmacy', 'order', 'delivery', 'cold chain']):
                reply = (
                    "💊 E-Pharmacy & Cold-Chain Support:\n"
                    "You can browse essential hematology tonics, iron supplements, and emergency coagulants in our 'Medicines' section. "
                    "All temperature-sensitive medicines are dispatched with insulated cold-chain telemetry."
                )
            elif any(k in lower for k in ['hello', 'hi', 'hey', 'start']):
                reply = (
                    f"Hello {user.first_name if user and user.is_authenticated else 'there'}! I am Hemocare Clinical AI Assistant. "
                    "I can assist you with:\n"
                    "• Interpreting CBC pathology lab reports\n"
                    "• Checking blood donation eligibility and local camps\n"
                    "• Finding specialist doctors across Pune, Mumbai & Delhi\n"
                    "• Answering questions on blood groups, emergency requisitions, and medications.\n"
                    "How can I assist your health today?"
                )
            else:
                reply = (
                    f"Thank you for your question. Hemocare AI is here to provide clinical and blood care guidance. "
                    "For specific diagnostic evaluation, please upload your latest CBC report or book a teleconsultation with one of our hematology specialists. "
                    "Is there a particular symptom, blood group inquiry, or camp detail I can help you with?"
                )
            ml_used, ml_predicted_class, ml_confidence = False, None, None

    # Save to ChatSession if user is authenticated
    if user and user.is_authenticated:
        session, _ = ChatSession.objects.get_or_create(user=user, defaults={'title': 'Health Consultation Chat'})
        ChatMessage.objects.create(session=session, sender='USER', message_text=prompt)
        ChatMessage.objects.create(
            session=session,
            sender='AI',
            message_text=reply,
            ml_predicted_class=ml_predicted_class,
            ml_confidence=ml_confidence,
        )

    return JsonResponse({
        'success': True,
        'reply': reply,
        'ml_used': ml_used,
        'ml_predicted_class': ml_predicted_class,
        'ml_confidence': ml_confidence,
    })


@csrf_exempt
@optional_jwt
def chatbot_history_view(request):
    user = getattr(request, 'user', None)
    if not user or not user.is_authenticated:
        return JsonResponse({'success': True, 'data': []})

    session = ChatSession.objects.filter(user=user).first()
    if not session:
        return JsonResponse({'success': True, 'data': []})

    messages = session.messages.all().order_by('timestamp')
    data = []
    for m in messages:
        data.append({
            'sender': m.sender,
            'message': m.message_text,
            'timestamp': m.timestamp.isoformat(),
        })

    return JsonResponse({
        'success': True,
        'data': data,
    })


@csrf_exempt
@optional_jwt
def donor_eligibility_prediction_view(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    if not getattr(request, 'user', None) or not request.user.is_authenticated:
        return JsonResponse({'error': 'Authentication required'}, status=401)
    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)

    if not isinstance(body, dict):
        return JsonResponse({'error': 'Invalid JSON'}, status=400)

    for field in ('age', 'weight', 'hemoglobin', 'total_donations'):
        if field not in body:
            return JsonResponse({'error': f'{field} is required'}, status=400)
        try:
            body[field] = float(body[field])
        except (TypeError, ValueError):
            return JsonResponse({'error': f'{field} must be numeric'}, status=400)

    prediction, confidence = ml_engine.predict_blood_eligibility(
        body['age'], body['weight'], body['hemoglobin'], body['total_donations']
    )
    if prediction is None:
        return JsonResponse({'success': False, 'error': 'ML model unavailable'}, status=503)

    raw = prediction
    s = str(raw).strip().lower()
    label = 'eligible' if s in {'true', 'yes', 'y', '1', 'eligible'} else 'not_eligible'
    return JsonResponse({
        'success': True,
        'ml_prediction': label,
        'raw_prediction': str(raw),
        'confidence': float(confidence) if confidence is not None else None,
        'features_used': ['Age', 'Weight_kg', 'Hemoglobin_g_dL', 'Total_Donations'],
        'disclaimer': 'ML assessment is informational only. Final eligibility is determined by a clinician.',
    })


# =====================================================================
# 11. EMERGENCY COMMAND CENTER & BLOOD REQUISITIONS
# =====================================================================
def blood_inventory_api(request):
    invs = BloodInventory.objects.all()
    data = []
    for i in invs:
        data.append({
            'blood_group': i.blood_group,
            'units_available': i.units_available,
            'status': i.get_status(),
        })
    return JsonResponse({
        'success': True,
        'data': {
            'inventory': data,
        },
    })


@csrf_exempt
def blood_requests_api(request):
    user = get_user_from_request(request)

    if request.method == 'GET':
        reqs = BloodRequest.objects.all().order_by('-created_at')[:50]
        data = []
        for r in reqs:
            data.append({
                'id': str(r.id),
                'requester_id': str(r.requester_id),
                'requester': {'name': r.requester.get_full_name() or r.requester.username},
                'patient_name': r.patient_name,
                'blood_group': r.blood_group,
                'units_requested': r.units_requested,
                'hospital_name': r.hospital_name,
                'hospital_city': r.hospital_city,
                'urgency': r.urgency,
                'status': r.status,
                'created_at': r.created_at.isoformat(),
            })
        return JsonResponse({
            'success': True,
            'data': {
                'requests': data,
            },
        })

    elif request.method == 'POST':
        try:
            body = json.loads(request.body.decode('utf-8'))
        except Exception:
            body = request.POST.dict()

        requester = user or User.objects.filter(role='ADMIN').first() or User.objects.first()
        blood_group = body.get('blood_group') or 'O_POS'
        units = int(body.get('units_requested', 1))
        hospital_name = (body.get('hospital_name') or 'AIIMS New Delhi').strip()
        hospital_city = (body.get('hospital_city') or (user.city if user and user.city else 'Pune')).strip()
        urgency = body.get('urgency', 'URGENT')

        req_obj = BloodRequest.objects.create(
            requester=requester,
            patient_name=body.get('patient_name', 'Trauma Bay Patient'),
            blood_group=blood_group,
            units_requested=units,
            hospital_name=hospital_name,
            hospital_city=hospital_city,
            urgency=urgency,
            clinical_reason=body.get('clinical_reason', 'Emergency Blood Requisition'),
            status='PENDING',
        )

        return JsonResponse({
            'success': True,
            'data': {
                'request': {
                    'id': str(req_obj.id),
                    'blood_group': req_obj.blood_group,
                    'units_requested': req_obj.units_requested,
                    'hospital_name': req_obj.hospital_name,
                    'status': req_obj.status,
                },
            },
        }, status=201)

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


@csrf_exempt
def blood_request_fulfill_api(request, req_id):
    if request.method not in ['PUT', 'POST']:
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)

    req_obj = BloodRequest.objects.filter(id=req_id).first()
    if not req_obj:
        return JsonResponse({'success': False, 'message': 'Requisition not found.'}, status=404)

    caller = get_user_from_request(request)
    if caller and caller.role == 'HOSPITAL' and not caller.is_superuser:
        my_hosp = _resolve_hospital_name(caller)
        if not _hospital_matches(my_hosp, req_obj.hospital_name):
            return JsonResponse({
                'success': False,
                'message': f"Access denied: this request targets '{req_obj.hospital_name}', not '{my_hosp}'.",
            }, status=403)

    # FEFO stock deduction
    inv = BloodInventory.objects.filter(blood_group=req_obj.blood_group).first()
    if inv:
        if inv.units_available >= req_obj.units_requested:
            inv.units_available -= req_obj.units_requested
            inv.save()
            # Mark units as dispatched
            available_units = BloodUnit.objects.filter(blood_group=req_obj.blood_group, status='AVAILABLE').order_by('expiry_date')[:req_obj.units_requested]
            for u in available_units:
                u.status = 'DISPATCHED'
                u.save()
        else:
            return JsonResponse({'success': False, 'message': 'Insufficient units in stock.'}, status=400)

    req_obj.status = 'FULFILLED'
    req_obj.fulfilled_at = datetime.utcnow()
    req_obj.save()

    return JsonResponse({'success': True, 'message': 'Requisition fulfilled successfully via FEFO dispatch.'})


@csrf_exempt
def blood_request_reject_api(request, req_id):
    if request.method not in ['PUT', 'POST']:
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)

    req_obj = BloodRequest.objects.filter(id=req_id).first()
    if not req_obj:
        return JsonResponse({'success': False, 'message': 'Requisition not found.'}, status=404)

    caller = get_user_from_request(request)
    if caller and caller.role == 'HOSPITAL' and not caller.is_superuser:
        my_hosp = _resolve_hospital_name(caller)
        if not _hospital_matches(my_hosp, req_obj.hospital_name):
            return JsonResponse({
                'success': False,
                'message': f"Access denied: this request targets '{req_obj.hospital_name}', not '{my_hosp}'.",
            }, status=403)

    req_obj.status = 'REJECTED'
    req_obj.save()
    return JsonResponse({'success': True, 'message': 'Requisition rejected.'})


# =====================================================================
# 12. BLOOD DONATION REGISTRATION (UNIFIED FOR ANY LOGGED-IN USER)
# =====================================================================
@csrf_exempt
@jwt_required
def patient_donations_api(request):
    user = request.user
    last_completed = Donation.objects.filter(donor=user, status='COMPLETED').order_by('-donation_date').first()
    days_remaining = 0
    eligible = True
    if last_completed:
        days_since = (date.today() - last_completed.donation_date).days
        if days_since < 56:
            eligible = False
            days_remaining = 56 - days_since

    if request.method == 'GET':
        qs = Donation.objects.filter(donor=user).select_related('camp').order_by('-donation_date', '-created_at')
        donations_list = [
            {
                'id': str(d.id),
                'blood_group': d.blood_group,
                'units_donated': d.units_donated,
                'donation_date': d.donation_date.isoformat(),
                'camp_id': str(d.camp_id) if d.camp_id else None,
                'camp_name': d.camp.name if d.camp else 'Central Blood Bank Walk-In',
                'status': d.status,
                'certificate_number': d.certificate_number,
                'created_at': d.created_at.isoformat(),
            }
            for d in qs
        ]
        return JsonResponse({
            'success': True,
            'eligible': eligible,
            'daysRemaining': days_remaining,
            'lastDonationDate': last_completed.donation_date.isoformat() if last_completed else None,
            'donations': donations_list,
        })

    elif request.method == 'POST':
        if not eligible:
            return JsonResponse({
                'success': False,
                'message': f'56-day cooldown active. You can donate again in {days_remaining} day(s).',
            }, status=400)

        try:
            body = json.loads(request.body.decode('utf-8'))
        except Exception:
            body = request.POST.dict()

        blood_group = (body.get('blood_group') or body.get('bloodGroup') or user.blood_group or 'O_POS').strip()
        raw_date = body.get('donation_date') or body.get('donationDate')
        try:
            donation_date = datetime.strptime(str(raw_date)[:10], '%Y-%m-%d').date() if raw_date else date.today()
        except Exception:
            donation_date = date.today()

        try:
            units_donated = max(1, min(2, int(body.get('units_donated', 1))))
        except Exception:
            units_donated = 1

        camp = None
        camp_id = body.get('camp_id') or body.get('campId')
        if camp_id:
            camp = BloodCamp.objects.filter(id=camp_id).first()
            if camp:
                camp.registered_donors.add(user)

        hb_val = None
        if body.get('hemoglobin_level') not in (None, ''):
            try:
                hb_val = float(body.get('hemoglobin_level'))
            except Exception:
                hb_val = None

        cert_no = f"HEMO-PUNE-{date.today().year}-{uuid.uuid4().hex[:6].upper()}"
        donation = Donation.objects.create(
            donor=user,
            blood_group=blood_group,
            units_donated=units_donated,
            donation_date=donation_date,
            camp=camp,
            hemoglobin_level=hb_val,
            status='PENDING',
            certificate_number=cert_no,
        )

        Notification.objects.create(
            patient=user,
            type='camp_alert',
            title='Blood Donation Registration Confirmed',
            message=(
                f'Your blood donation registration ({cert_no}) for {donation_date.strftime("%d %b %Y")} '
                f'at {camp.name if camp else "Central Blood Bank"} is scheduled.'
            ),
        )
        send_user_email(
            user,
            f'Hemocare Blood Donation Registration #{cert_no}',
            f'Hello {user.get_full_name() or user.username},\n\nThank you for registering to donate blood ({blood_group}) on {donation_date.strftime("%d %b %Y")} at {camp.name if camp else "Central Blood Bank"}.\nReference ID: {cert_no}',
        )

        return JsonResponse({
            'success': True,
            'message': f'Registered for blood donation! Reference #{cert_no}.',
            'donation': {
                'id': str(donation.id),
                'blood_group': donation.blood_group,
                'units_donated': donation.units_donated,
                'donation_date': donation.donation_date.isoformat(),
                'camp_id': str(camp.id) if camp else None,
                'camp_name': camp.name if camp else 'Central Blood Bank Walk-In',
                'status': donation.status,
                'certificate_number': donation.certificate_number,
            },
        }, status=201)

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


# =====================================================================
# 13. DEDICATED DOCTOR PORTAL APIS
# =====================================================================
def _require_doctor_or_admin(user):
    return user.role in ('DOCTOR', 'ADMIN') or user.is_superuser


@csrf_exempt
@jwt_required
def doctor_profile_api(request):
    if not _require_doctor_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Doctor access required.'}, status=403)

    doc = _get_or_create_doctor_entity(request.user)

    if request.method == 'GET':
        return JsonResponse({'success': True, 'doctor': doc.to_dict()})

    if request.method in ('PUT', 'PATCH', 'POST'):
        try:
            body = json.loads(request.body.decode('utf-8'))
        except Exception:
            body = request.POST.dict()

        if 'name' in body and str(body['name']).strip():
            doc.name = str(body['name']).strip()
        if 'specialty' in body and str(body['specialty']).strip():
            doc.specialty = str(body['specialty']).strip()
        if 'qualification' in body:
            doc.qualification = str(body['qualification'] or '').strip()
        if 'hospital_name' in body or 'hospitalName' in body:
            doc.hospital_name = str(body.get('hospital_name') or body.get('hospitalName') or '').strip() or doc.hospital_name
        if 'city' in body and str(body['city']).strip():
            doc.city = str(body['city']).strip()
            request.user.city = doc.city
        if 'address' in body:
            doc.address = str(body['address'] or '').strip()
        if 'phone' in body:
            doc.phone = str(body['phone'] or '').strip()
            request.user.phone = doc.phone
        if 'experience_yrs' in body or 'experienceYrs' in body:
            try:
                doc.experience_yrs = max(0, int(body.get('experience_yrs', body.get('experienceYrs'))))
            except Exception:
                pass
        if 'is_available' in body or 'isAvailable' in body:
            val = body.get('is_available', body.get('isAvailable'))
            if isinstance(val, bool):
                doc.is_available = val
            elif isinstance(val, str):
                doc.is_available = val.lower() in ('true', '1', 'yes')

        doc.save()
        request.user.save(update_fields=['city', 'phone'])

        c_doc = getattr(request.user, 'doctor_profile', None)
        if c_doc:
            c_doc.qualification = doc.qualification or c_doc.qualification
            c_doc.hospital_name = doc.hospital_name
            c_doc.experience_years = doc.experience_yrs
            c_doc.is_available_today = doc.is_available
            c_doc.save()

        return JsonResponse({
            'success': True,
            'message': 'Doctor profile & availability updated.',
            'doctor': doc.to_dict(),
        })

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


@csrf_exempt
@jwt_required
def doctor_appointments_api(request):
    if not _require_doctor_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Doctor access required.'}, status=403)

    doc = _get_or_create_doctor_entity(request.user)
    meetings = PatientMeeting.objects.filter(doctor=doc).select_related('patient').order_by('-scheduled_at')

    data = []
    for m in meetings:
        p = m.patient
        item = m.to_dict()
        item['patient'] = {
            'id': str(p.id),
            'name': p.get_full_name() or p.username,
            'email': p.email,
            'phone': p.phone,
            'blood_group': p.blood_group,
            'city': p.city,
        }
        data.append(item)

    return JsonResponse({
        'success': True,
        'doctor': doc.to_dict(),
        'appointments': data,
    })


@csrf_exempt
@jwt_required
def doctor_appointment_status_api(request, meeting_id):
    if not _require_doctor_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Doctor access required.'}, status=403)
    if request.method not in ('POST', 'PUT', 'PATCH'):
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)

    doc = _get_or_create_doctor_entity(request.user)
    meeting = PatientMeeting.objects.filter(id=meeting_id, doctor=doc).select_related('patient').first()
    if not meeting:
        return JsonResponse({'success': False, 'message': 'Appointment not found.'}, status=404)

    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        body = request.POST.dict()

    new_status = (body.get('status') or '').strip().upper()
    if new_status not in ('SCHEDULED', 'ACCEPTED', 'COMPLETED', 'CANCELLED'):
        return JsonResponse({'success': False, 'message': 'Invalid appointment status.'}, status=400)

    meeting.status = new_status
    if 'notes' in body and body['notes'] is not None:
        meeting.notes = str(body['notes']).strip()
    if 'joinLink' in body and str(body['joinLink']).strip():
        meeting.join_link = str(body['joinLink']).strip()
    meeting.save()

    status_label = {
        'ACCEPTED': 'accepted',
        'COMPLETED': 'marked as completed',
        'CANCELLED': 'declined/cancelled',
    }.get(new_status, new_status.lower())

    Notification.objects.create(
        patient=meeting.patient,
        type='meeting_reminder',
        title=f'Appointment {new_status.title()} by {doc.name}',
        message=f'{doc.name} has {status_label} your {meeting.mode} consultation scheduled for {meeting.scheduled_at.strftime("%b %d, %Y at %I:%M %p")}.',
    )
    send_user_email(
        meeting.patient,
        f'Hemocare: Appointment {new_status.title()} by {doc.name}',
        f'Hello {meeting.patient.get_full_name() or meeting.patient.username},\n\n{doc.name} has {status_label} your {meeting.mode} consultation for {meeting.scheduled_at.strftime("%d %b %Y at %I:%M %p")}.\nJoin/Meeting Link: {meeting.join_link}',
    )

    return JsonResponse({
        'success': True,
        'message': f'Appointment {status_label}.',
        'appointment': meeting.to_dict(),
    })


@csrf_exempt
@jwt_required
def doctor_patients_api(request):
    if not _require_doctor_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Doctor access required.'}, status=403)

    doc = _get_or_create_doctor_entity(request.user)
    meeting_patient_ids = set(PatientMeeting.objects.filter(doctor=doc).values_list('patient_id', flat=True))
    chat_patient_ids = set(DoctorChatMessage.objects.filter(doctor=doc).values_list('user_id', flat=True))
    patient_ids = meeting_patient_ids | chat_patient_ids

    patients = User.objects.filter(id__in=patient_ids).order_by('first_name', 'username')
    result = []
    for p in patients:
        prof, _ = UserProfile.objects.get_or_create(user=p)
        bmi = prof.calculate_bmi() if hasattr(prof, 'calculate_bmi') else prof.bmi
        appts = PatientMeeting.objects.filter(doctor=doc, patient=p).order_by('-scheduled_at')
        reports = PatientReport.objects.filter(user=p).order_by('-created_at')[:5]
        last_msg = DoctorChatMessage.objects.filter(doctor=doc, user=p).order_by('-created_at').first()
        unread_count = DoctorChatMessage.objects.filter(doctor=doc, user=p, sender='USER', read_at__isnull=True).count()

        result.append({
            'id': str(p.id),
            'name': p.get_full_name() or p.username,
            'username': p.username,
            'email': p.email,
            'phone': p.phone,
            'blood_group': p.blood_group,
            'city': p.city,
            'profile': {
                'dob': prof.dob.isoformat() if prof.dob else None,
                'gender': prof.gender,
                'weight_kg': prof.weight_kg,
                'height_cm': prof.height_cm,
                'bmi': bmi,
                'address': prof.address,
                'emergency_contact': prof.emergency_contact,
                'conditions': prof.existing_conditions or '',
                'allergies': prof.allergies or '',
            },
            'appointmentsCount': appts.count(),
            'latestAppointment': appts.first().to_dict() if appts.exists() else None,
            'reports': [r.to_dict() for r in reports],
            'unreadMessages': unread_count,
            'lastMessage': last_msg.to_dict() if last_msg else None,
        })

    return JsonResponse({
        'success': True,
        'patients': result,
    })


@csrf_exempt
@jwt_required
def doctor_patient_chat_api(request, patient_id):
    if not _require_doctor_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Doctor access required.'}, status=403)

    doc = _get_or_create_doctor_entity(request.user)
    patient = User.objects.filter(id=patient_id).first()
    if not patient:
        return JsonResponse({'success': False, 'message': 'Patient not found.'}, status=404)

    if request.method == 'GET':
        DoctorChatMessage.objects.filter(
            doctor=doc, user=patient, sender='USER', read_at__isnull=True
        ).update(read_at=timezone.now())
        msgs = DoctorChatMessage.objects.filter(doctor=doc, user=patient).order_by('created_at')
        return JsonResponse({
            'success': True,
            'patient': {
                'id': str(patient.id),
                'name': patient.get_full_name() or patient.username,
                'email': patient.email,
                'blood_group': patient.blood_group,
            },
            'messages': [m.to_dict() for m in msgs],
        })

    if request.method == 'POST':
        try:
            body = json.loads(request.body.decode('utf-8'))
        except Exception:
            body = request.POST.dict()

        text = (body.get('message') or '').strip()
        if not text:
            return JsonResponse({'success': False, 'message': 'Message cannot be empty.'}, status=400)

        msg = DoctorChatMessage.objects.create(
            user=patient,
            doctor=doc,
            sender='DOCTOR',
            message=text,
        )

        Notification.objects.create(
            patient=patient,
            type='doctor_message',
            title=f'New Message from {doc.name}',
            message=text[:140],
        )
        send_user_email(
            patient,
            f'Hemocare: New Message from {doc.name}',
            f'Hello {patient.get_full_name() or patient.username},\n\n{doc.name} sent you a message:\n\n"{text}"\n\nOpen your Appointments page on Hemocare to reply.',
        )

        return JsonResponse({
            'success': True,
            'message': msg.to_dict(),
        }, status=201)

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


@csrf_exempt
@jwt_required
def auth_test_email(request):
    if request.method != 'POST':
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        body = {}

    target_email = (body.get('email') or request.user.email or '').strip()
    if not target_email or '@' not in target_email:
        return JsonResponse({'success': False, 'message': 'Please enter a valid email address.'}, status=400)

    ok, detail = send_email_message(
        target_email,
        'Hemocare Email Notification Test',
        f'Hello {request.user.get_full_name() or request.user.username},\n\nYour Hemocare email notification alerts are active and working properly!',
    )
    if ok:
        return JsonResponse({'success': True, 'message': detail})
    return JsonResponse({'success': False, 'message': f'Could not send email: {detail}'}, status=400)


# =====================================================================
# 14. DEDICATED HOSPITAL & ADMIN PORTAL APIS
# =====================================================================
def _require_hospital_or_admin(user):
    return user.role in ('HOSPITAL', 'ADMIN') or user.is_superuser or user.is_staff


def _is_admin_user(user):
    return user.role == 'ADMIN' or user.is_superuser or user.is_staff


def _serialize_hospital_request(r, viewer_user):
    my_hosp = _resolve_hospital_name(viewer_user)
    can_manage = _is_admin_user(viewer_user) or _hospital_matches(my_hosp, r.hospital_name)
    return {
        'id': str(r.id),
        'requester_id': str(r.requester_id),
        'requester': {
            'name': r.requester.get_full_name() or r.requester.username,
            'email': r.requester.email,
        },
        'patient_name': r.patient_name,
        'blood_group': r.blood_group,
        'units_requested': r.units_requested,
        'hospital_name': r.hospital_name,
        'hospital_city': r.hospital_city,
        'urgency': r.urgency,
        'clinical_reason': r.clinical_reason,
        'status': r.status,
        'can_manage': can_manage,
        'created_at': r.created_at.isoformat(),
        'fulfilled_at': r.fulfilled_at.isoformat() if r.fulfilled_at else None,
    }


def hospitals_catalog_api(request):
    """Public list of registered hospitals for blood request target selection."""
    names = set()
    for p in UserProfile.objects.select_related('user').filter(user__role='HOSPITAL'):
        h = _resolve_hospital_name(p.user)
        if h:
            names.add(h)
    for doc_hosp in DoctorEntity.objects.values_list('hospital_name', flat=True).distinct():
        if doc_hosp and doc_hosp.strip():
            names.add(doc_hosp.strip())
    return JsonResponse({
        'success': True,
        'hospitals': sorted(names),
    })


@csrf_exempt
@jwt_required
def hospital_profile_api(request):
    if not _require_hospital_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Hospital or Admin access required.'}, status=403)

    user = request.user
    profile, _ = UserProfile.objects.get_or_create(user=user)
    hospital_name = _resolve_hospital_name(user)

    if request.method == 'GET':
        return JsonResponse({
            'success': True,
            'hospital': {
                'id': str(user.id),
                'name': user.get_full_name() or user.username,
                'email': user.email,
                'phone': user.phone or '+91-11-26588500',
                'role': user.role,
                'hospital_name': hospital_name or 'Hemocare Central Hospital',
                'gst_number': profile.gst_number or '',
                'hospital_specialization': profile.hospital_specialization or '',
                'city': user.city or 'Pune',
                'address': profile.address or '',
            },
        })

    if request.method in ('PUT', 'PATCH'):
        try:
            body = json.loads(request.body.decode('utf-8'))
        except Exception:
            body = request.POST.dict()

        if 'hospital_name' in body and str(body['hospital_name']).strip():
            profile.hospital_name = str(body['hospital_name']).strip()
        if 'gst_number' in body:
            profile.gst_number = str(body['gst_number']).strip()
        if 'hospital_specialization' in body:
            profile.hospital_specialization = str(body['hospital_specialization']).strip()
        if 'address' in body:
            profile.address = str(body['address']).strip()
        profile.save()

        if 'city' in body and str(body['city']).strip():
            user.city = str(body['city']).strip()
        if 'phone' in body:
            user.phone = str(body['phone']).strip()
        if 'name' in body and str(body['name']).strip():
            parts = str(body['name']).strip().split(' ', 1)
            user.first_name = parts[0]
            user.last_name = parts[1] if len(parts) > 1 else ''
        user.save()

        return JsonResponse({
            'success': True,
            'message': 'Hospital profile updated.',
            'hospital': {
                'id': str(user.id),
                'name': user.get_full_name() or user.username,
                'email': user.email,
                'phone': user.phone or '',
                'role': user.role,
                'hospital_name': _resolve_hospital_name(user) or 'Hemocare Central Hospital',
                'gst_number': profile.gst_number or '',
                'hospital_specialization': profile.hospital_specialization or '',
                'city': user.city or 'Pune',
                'address': profile.address or '',
            },
        })

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


@csrf_exempt
@jwt_required
def hospital_accounts_api(request):
    """Create or list Hospital accounts from the Hospital/Admin Command Dashboard."""
    if not _is_admin_user(request.user):
        return JsonResponse({'success': False, 'message': 'Admin access required.'}, status=403)

    if request.method == 'GET':
        hosp_users = User.objects.filter(role='HOSPITAL').select_related('profile').order_by('-created_at')
        items = []
        for hu in hosp_users:
            prof = getattr(hu, 'profile', None)
            items.append({
                'id': str(hu.id),
                'hospital_name': _resolve_hospital_name(hu),
                'gst_number': prof.gst_number if prof else '',
                'hospital_specialization': prof.hospital_specialization if prof else '',
                'email': hu.email,
                'phone': hu.phone or '',
                'city': hu.city or '',
                'address': prof.address if prof else '',
            })
        return JsonResponse({'success': True, 'hospitals': items})

    if request.method == 'POST':
        try:
            body = json.loads(request.body.decode('utf-8'))
        except Exception:
            body = request.POST.dict()

        hospital_name = (body.get('hospital_name') or body.get('hospitalName') or '').strip()
        gst_number = (body.get('gst_number') or body.get('gstNumber') or '').strip()
        hospital_specialization = (
            body.get('hospital_specialization') or body.get('hospitalSpecialization') or ''
        ).strip()
        email = (body.get('email') or '').strip().lower()
        phone = (body.get('phone') or '').strip()
        address = (body.get('address') or '').strip()
        city = (body.get('city') or 'Pune').strip()
        password = (body.get('password') or 'HospitalPassword123!').strip()

        if not hospital_name or not email or '@' not in email:
            return JsonResponse({'success': False, 'message': 'Hospital name and valid email are required.'}, status=400)
        if User.objects.filter(email=email).exists():
            return JsonResponse({'success': False, 'message': 'An account with this email already exists.'}, status=400)

        base_username = email.split('@')[0]
        username = base_username
        counter = 1
        while User.objects.filter(username=username).exists():
            username = f"{base_username}_{counter}"
            counter += 1

        parts = hospital_name.split(' ', 1)
        new_hosp = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            first_name=parts[0],
            last_name=parts[1] if len(parts) > 1 else '',
            role='HOSPITAL',
            phone=phone,
            city=city,
        )
        UserProfile.objects.create(
            user=new_hosp,
            hospital_name=hospital_name,
            gst_number=gst_number,
            hospital_specialization=hospital_specialization,
            address=address,
        )

        return JsonResponse({
            'success': True,
            'message': f'Hospital account created for {hospital_name}.',
            'hospital': {
                'id': str(new_hosp.id),
                'hospital_name': hospital_name,
                'gst_number': gst_number,
                'hospital_specialization': hospital_specialization,
                'email': email,
                'phone': phone,
                'city': city,
                'address': address,
            },
        }, status=201)

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


@jwt_required
def hospital_overview_api(request):
    if not _require_hospital_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Hospital or Admin access required.'}, status=403)

    _sync_doctor_users()
    user = request.user
    is_admin = _is_admin_user(user)
    my_hospital = _resolve_hospital_name(user) or 'Hemocare Central Network'

    all_reqs = BloodRequest.objects.select_related('requester').order_by('-created_at')
    if is_admin:
        scoped_reqs = list(all_reqs)
        scoped_docs = list(DoctorEntity.objects.all())
    else:
        scoped_reqs = [r for r in all_reqs if _hospital_matches(my_hospital, r.hospital_name)]
        scoped_docs = [d for d in DoctorEntity.objects.all() if _hospital_matches(my_hospital, d.hospital_name)]

    invs = BloodInventory.objects.all()
    inventory = [
        {
            'blood_group': i.blood_group,
            'units_available': i.units_available,
            'status': i.get_status(),
        }
        for i in invs
    ]

    summary = {
        'total': len(scoped_reqs),
        'pending': sum(1 for r in scoped_reqs if r.status == 'PENDING'),
        'approved': sum(1 for r in scoped_reqs if r.status == 'APPROVED'),
        'fulfilled': sum(1 for r in scoped_reqs if r.status == 'FULFILLED'),
        'rejected': sum(1 for r in scoped_reqs if r.status == 'REJECTED'),
    }

    return JsonResponse({
        'success': True,
        'hospital_name': my_hospital,
        'role': user.role,
        'is_admin': is_admin,
        'requests_summary': summary,
        'doctors_summary': {
            'total': len(scoped_docs),
            'available': sum(1 for d in scoped_docs if d.is_available),
        },
        'total_blood_units': sum(i['units_available'] for i in inventory),
        'inventory': inventory,
        'recent_requests': [_serialize_hospital_request(r, user) for r in scoped_reqs[:20]],
    })


@jwt_required
def hospital_requests_api(request):
    if not _require_hospital_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Hospital or Admin access required.'}, status=403)

    user = request.user
    is_admin = _is_admin_user(user)
    my_hospital = _resolve_hospital_name(user)
    scope = request.GET.get('scope') or ('all' if is_admin else 'hospital')
    status_filter = (request.GET.get('status') or '').upper().strip()
    hospital_filter = (request.GET.get('hospital') or '').strip()

    qs = BloodRequest.objects.select_related('requester').order_by('-created_at')
    if status_filter and status_filter != 'ALL':
        qs = qs.filter(status=status_filter)

    items = list(qs)
    if scope != 'all' and not is_admin:
        items = [r for r in items if _hospital_matches(my_hospital, r.hospital_name)]
    elif hospital_filter:
        items = [r for r in items if _hospital_matches(hospital_filter, r.hospital_name)]

    return JsonResponse({
        'success': True,
        'hospital_name': my_hospital,
        'is_admin': is_admin,
        'requests': [_serialize_hospital_request(r, user) for r in items],
    })


@csrf_exempt
@jwt_required
def hospital_request_action_api(request, req_id, action):
    if request.method not in ('POST', 'PUT', 'PATCH'):
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
    if not _require_hospital_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Hospital or Admin access required.'}, status=403)

    req_obj = BloodRequest.objects.select_related('requester').filter(id=req_id).first()
    if not req_obj:
        return JsonResponse({'success': False, 'message': 'Blood requisition not found.'}, status=404)

    my_hospital = _resolve_hospital_name(request.user)
    if not _is_admin_user(request.user) and not _hospital_matches(my_hospital, req_obj.hospital_name):
        return JsonResponse({
            'success': False,
            'message': f"Access denied: this request is assigned to '{req_obj.hospital_name}', not '{my_hospital}'.",
        }, status=403)

    if action == 'accept':
        if req_obj.status not in ('PENDING',):
            return JsonResponse({'success': False, 'message': f'Cannot accept request with status {req_obj.status}.'}, status=400)
        req_obj.status = 'APPROVED'
        req_obj.save()
        Notification.objects.create(
            patient=req_obj.requester,
            type='order_status',
            title=f'Blood Request Accepted by {req_obj.hospital_name}',
            message=f'Your request for {req_obj.units_requested} unit(s) of {req_obj.blood_group} ({req_obj.patient_name}) has been accepted by {req_obj.hospital_name}.',
        )
        send_user_email(
            req_obj.requester,
            f'Hemocare: Blood Request Accepted ({req_obj.hospital_name})',
            f'Hello {req_obj.requester.get_full_name() or req_obj.requester.username},\n\nYour blood request for {req_obj.patient_name} ({req_obj.units_requested} unit(s) of {req_obj.blood_group}) has been ACCEPTED by {req_obj.hospital_name}.',
        )
        return JsonResponse({
            'success': True,
            'message': f'Blood request accepted for {req_obj.hospital_name}.',
            'request': _serialize_hospital_request(req_obj, request.user),
        })

    if action == 'fulfill':
        if req_obj.status not in ('PENDING', 'APPROVED'):
            return JsonResponse({'success': False, 'message': f'Cannot fulfill request with status {req_obj.status}.'}, status=400)
        inv = BloodInventory.objects.filter(blood_group=req_obj.blood_group).first()
        if inv:
            if inv.units_available >= req_obj.units_requested:
                inv.units_available -= req_obj.units_requested
                inv.save()
                available_units = BloodUnit.objects.filter(
                    blood_group=req_obj.blood_group, status='AVAILABLE'
                ).order_by('expiry_date')[:req_obj.units_requested]
                for u in available_units:
                    u.status = 'DISPATCHED'
                    u.save()
            else:
                return JsonResponse({'success': False, 'message': 'Insufficient units in stock.'}, status=400)

        req_obj.status = 'FULFILLED'
        req_obj.fulfilled_at = datetime.utcnow()
        req_obj.save()
        Notification.objects.create(
            patient=req_obj.requester,
            type='order_status',
            title=f'Blood Units Dispatched ({req_obj.hospital_name})',
            message=f'{req_obj.units_requested} unit(s) of {req_obj.blood_group} dispatched via FEFO for {req_obj.patient_name}.',
        )
        send_user_email(
            req_obj.requester,
            f'Hemocare: Blood Request Fulfilled ({req_obj.hospital_name})',
            f'Hello {req_obj.requester.get_full_name() or req_obj.requester.username},\n\nYour blood requisition for {req_obj.patient_name} ({req_obj.units_requested} unit(s) of {req_obj.blood_group}) has been FULFILLED via FEFO dispatch by {req_obj.hospital_name}.',
        )
        return JsonResponse({
            'success': True,
            'message': 'Requisition fulfilled via FEFO dispatch.',
            'request': _serialize_hospital_request(req_obj, request.user),
        })

    if action == 'reject':
        if req_obj.status not in ('PENDING', 'APPROVED'):
            return JsonResponse({'success': False, 'message': f'Cannot reject request with status {req_obj.status}.'}, status=400)
        req_obj.status = 'REJECTED'
        req_obj.save()
        Notification.objects.create(
            patient=req_obj.requester,
            type='order_status',
            title=f'Blood Request Declined ({req_obj.hospital_name})',
            message=f'Your blood request for {req_obj.patient_name} ({req_obj.blood_group}) was declined by {req_obj.hospital_name}.',
        )
        return JsonResponse({
            'success': True,
            'message': 'Requisition rejected.',
            'request': _serialize_hospital_request(req_obj, request.user),
        })

    return JsonResponse({'success': False, 'message': 'Unsupported action.'}, status=400)


@csrf_exempt
@jwt_required
def hospital_doctors_api(request):
    if not _require_hospital_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Hospital or Admin access required.'}, status=403)

    _sync_doctor_users()
    user = request.user
    is_admin = _is_admin_user(user)
    my_hospital = _resolve_hospital_name(user) or 'Hemocare Central Hospital'

    if request.method == 'GET':
        hospital_filter = (request.GET.get('hospital') or '').strip()
        docs = list(DoctorEntity.objects.all().order_by('-created_at'))
        if not is_admin:
            docs = [d for d in docs if _hospital_matches(my_hospital, d.hospital_name)]
        elif hospital_filter:
            docs = [d for d in docs if _hospital_matches(hospital_filter, d.hospital_name)]

        return JsonResponse({
            'success': True,
            'hospital_name': my_hospital,
            'is_admin': is_admin,
            'doctors': [d.to_dict() for d in docs],
        })

    if request.method == 'POST':
        try:
            body = json.loads(request.body.decode('utf-8'))
        except Exception:
            body = request.POST.dict()

        name = (body.get('name') or '').strip()
        specialty = (body.get('specialty') or '').strip()
        if not name or not specialty:
            return JsonResponse({'success': False, 'message': 'Doctor name and specialty are required.'}, status=400)

        target_hospital = my_hospital if not is_admin else ((body.get('hospital_name') or '').strip() or my_hospital)
        city = (body.get('city') or user.city or 'Pune').strip()
        address = (body.get('address') or f"{target_hospital}, {city}").strip()
        phone = (body.get('phone') or '').strip()
        email = (body.get('email') or '').strip().lower()
        qualification = (body.get('qualification') or 'MBBS, MD').strip()
        try:
            experience_yrs = max(0, int(body.get('experience_yrs', 5)))
        except (TypeError, ValueError):
            experience_yrs = 5
        is_available = bool(body.get('is_available', True))
        password = (body.get('password') or '').strip()

        linked_user = None
        if email:
            linked_user = User.objects.filter(email__iexact=email).first()
            if not linked_user and (password or body.get('create_login')):
                clean_name = name.replace('Dr.', '').replace('dr.', '').strip()
                parts = clean_name.split(' ', 1)
                username_base = email.split('@')[0].replace('.', '_')
                username = username_base
                idx = 1
                while User.objects.filter(username=username).exists():
                    username = f"{username_base}_{idx}"
                    idx += 1
                linked_user = User.objects.create_user(
                    username=username,
                    email=email,
                    password=password or 'doctor123',
                    first_name=parts[0] if parts else clean_name,
                    last_name=parts[1] if len(parts) > 1 else '',
                    role='DOCTOR',
                    city=city,
                    phone=phone,
                )

        if linked_user and DoctorEntity.objects.filter(user=linked_user).exists():
            doc = DoctorEntity.objects.get(user=linked_user)
            doc.name = name
            doc.specialty = specialty
            doc.hospital_name = target_hospital
            doc.city = city
            doc.address = address
            doc.phone = phone
            doc.email = email
            doc.qualification = qualification
            doc.experience_yrs = experience_yrs
            doc.is_available = is_available
            doc.save()
        else:
            doc = DoctorEntity.objects.create(
                user=linked_user,
                name=name,
                specialty=specialty,
                hospital_name=target_hospital,
                city=city,
                address=address,
                phone=phone,
                email=email,
                qualification=qualification,
                experience_yrs=experience_yrs,
                is_available=is_available,
            )

        return JsonResponse({
            'success': True,
            'message': f'{doc.name} listed under {target_hospital}.',
            'doctor': doc.to_dict(),
        }, status=201)

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


@csrf_exempt
@jwt_required
def hospital_doctor_detail_api(request, doctor_id):
    if not _require_hospital_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Hospital or Admin access required.'}, status=403)

    doc = DoctorEntity.objects.filter(id=doctor_id).first()
    if not doc:
        return JsonResponse({'success': False, 'message': 'Doctor not found.'}, status=404)

    my_hospital = _resolve_hospital_name(request.user)
    if not _is_admin_user(request.user) and not _hospital_matches(my_hospital, doc.hospital_name):
        return JsonResponse({'success': False, 'message': 'You can only manage doctors registered under your hospital.'}, status=403)

    if request.method in ('PATCH', 'PUT'):
        try:
            body = json.loads(request.body.decode('utf-8'))
        except Exception:
            body = request.POST.dict()

        for field in ('name', 'specialty', 'qualification', 'phone', 'email', 'city', 'address'):
            if field in body:
                setattr(doc, field, str(body[field]).strip())
        if 'experience_yrs' in body:
            try:
                doc.experience_yrs = max(0, int(body['experience_yrs']))
            except (TypeError, ValueError):
                pass
        if 'is_available' in body:
            doc.is_available = bool(body['is_available'])
        doc.save()
        return JsonResponse({'success': True, 'message': 'Doctor updated.', 'doctor': doc.to_dict()})

    if request.method == 'DELETE':
        doc_name = doc.name
        doc.delete()
        return JsonResponse({'success': True, 'message': f'{doc_name} removed from hospital roster.'})

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


@csrf_exempt
@jwt_required
def hospital_inventory_api(request):
    """Hospital & Admin blood stock management + traceable FEFO blood unit creation."""
    if not _require_hospital_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Hospital or Admin access required.'}, status=403)

    my_hospital = _resolve_hospital_name(request.user) or 'Central Blood Bank'

    if request.method == 'GET':
        sync_inventory_counts()
        invs = BloodInventory.objects.all().order_by('blood_group')
        inventory_data = [
            {
                'blood_group': i.blood_group,
                'units_available': i.units_available,
                'critical_threshold': i.critical_threshold,
                'status': i.get_status(),
            }
            for i in invs
        ]
        fefo_units = BloodUnit.objects.filter(
            status='AVAILABLE', expiry_date__gte=date.today()
        ).order_by('expiry_date', 'id')[:30]
        units_data = [
            {
                'id': str(u.id),
                'unit_code': str(u.unit_code)[:12].upper(),
                'blood_group': u.blood_group,
                'collected_date': u.collected_date.isoformat(),
                'expiry_date': u.expiry_date.isoformat(),
                'days_left': u.days_until_expiry(),
                'storage_location': u.storage_location,
                'status': u.status,
            }
            for u in fefo_units
        ]
        return JsonResponse({
            'success': True,
            'hospital_name': my_hospital,
            'inventory': inventory_data,
            'fefo_units': units_data,
        })

    if request.method == 'POST':
        try:
            body = json.loads(request.body.decode('utf-8'))
        except Exception:
            body = request.POST.dict()

        valid_groups = {'A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG'}
        blood_group = (body.get('blood_group') or '').strip().upper()
        if blood_group not in valid_groups:
            return JsonResponse({'success': False, 'message': 'Valid blood_group is required.'}, status=400)

        try:
            units = int(body.get('units', 1))
        except (TypeError, ValueError):
            return JsonResponse({'success': False, 'message': 'Units must be a whole number.'}, status=400)

        if units < 1 or units > 50:
            return JsonResponse({'success': False, 'message': 'Units must be between 1 and 50 per batch.'}, status=400)

        raw_collected = body.get('collected_date')
        try:
            collected_date = (
                datetime.strptime(str(raw_collected)[:10], '%Y-%m-%d').date()
                if raw_collected
                else date.today()
            )
        except Exception:
            collected_date = date.today()

        raw_expiry = body.get('expiry_date')
        try:
            expiry_date = (
                datetime.strptime(str(raw_expiry)[:10], '%Y-%m-%d').date()
                if raw_expiry
                else collected_date + timedelta(days=42)
            )
        except Exception:
            expiry_date = collected_date + timedelta(days=42)

        if expiry_date < date.today():
            return JsonResponse({'success': False, 'message': 'Expiry date cannot be in the past.'}, status=400)

        storage_location = (body.get('storage_location') or f'{my_hospital} Cold Bay').strip()

        for _ in range(units):
            BloodUnit.objects.create(
                blood_group=blood_group,
                collected_date=collected_date,
                expiry_date=expiry_date,
                storage_location=storage_location,
                status='AVAILABLE',
            )

        sync_inventory_counts()
        inv = BloodInventory.objects.filter(blood_group=blood_group).first()
        return JsonResponse({
            'success': True,
            'message': f'Added {units} traceable unit(s) of {blood_group} to FEFO cold storage.',
            'blood_group': blood_group,
            'units_available': inv.units_available if inv else units,
        }, status=201)

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


@jwt_required
def hospital_donations_api(request):
    """List donor registrations for Hospital/Admin verification."""
    if not _require_hospital_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Hospital or Admin access required.'}, status=403)

    qs = Donation.objects.select_related('donor', 'camp').order_by('-created_at')[:50]
    items = [
        {
            'id': str(d.id),
            'donor_name': d.donor.get_full_name() or d.donor.username,
            'donor_email': d.donor.email,
            'blood_group': d.blood_group,
            'units_donated': d.units_donated,
            'donation_date': d.donation_date.isoformat(),
            'camp_name': d.camp.name if d.camp else 'Walk-In Blood Bank',
            'hemoglobin_level': d.hemoglobin_level,
            'status': d.status,
            'certificate_number': d.certificate_number,
        }
        for d in qs
    ]
    return JsonResponse({'success': True, 'donations': items})


@csrf_exempt
@jwt_required
def hospital_donation_action_api(request, donation_id, action):
    """Approve (credit FEFO stock) or defer/reject a donor registration."""
    if request.method not in ('POST', 'PUT', 'PATCH'):
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
    if not _require_hospital_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Hospital or Admin access required.'}, status=403)

    donation = Donation.objects.select_related('donor', 'camp').filter(id=donation_id).first()
    if not donation:
        return JsonResponse({'success': False, 'message': 'Donation record not found.'}, status=404)

    my_hospital = _resolve_hospital_name(request.user) or 'Hemocare Blood Bank'

    if action == 'approve':
        if donation.status == 'COMPLETED':
            return JsonResponse({'success': False, 'message': 'Donation is already completed.'}, status=400)

        donation.status = 'COMPLETED'
        donation.verified_by = request.user
        donation.save(update_fields=['status', 'verified_by'])

        for _ in range(donation.units_donated):
            BloodUnit.objects.create(
                blood_group=donation.blood_group,
                collected_date=donation.donation_date,
                expiry_date=donation.donation_date + timedelta(days=42),
                donor=donation.donor,
                camp=donation.camp,
                status='AVAILABLE',
                storage_location=f'{my_hospital} Cold Bay',
            )
        sync_inventory_counts()

        prof, _ = UserProfile.objects.get_or_create(user=donation.donor)
        prof.last_donation_date = donation.donation_date
        prof.save(update_fields=['last_donation_date'])

        Notification.objects.create(
            patient=donation.donor,
            type='camp_alert',
            title='Blood Donation Verified & Stock Credited',
            message=f'Thank you! Your {donation.blood_group} donation ({donation.certificate_number}) was verified by {my_hospital}.',
        )
        send_user_email(
            donation.donor,
            f'Hemocare Donation Certificate #{donation.certificate_number}',
            f'Hello {donation.donor.get_full_name() or donation.donor.username},\n\nYour blood donation ({donation.blood_group}) has been verified and added to cold storage by {my_hospital}. Certificate ID: {donation.certificate_number}.',
        )
        return JsonResponse({
            'success': True,
            'message': f'Donation verified! +{donation.units_donated} unit(s) of {donation.blood_group} added to FEFO stock.',
        })

    if action == 'reject':
        if donation.status == 'COMPLETED':
            return JsonResponse({'success': False, 'message': 'Completed donations cannot be deferred.'}, status=400)
        try:
            body = json.loads(request.body.decode('utf-8'))
        except Exception:
            body = {}
        reason = (body.get('rejection_reason') or '').strip() or 'Deferred during clinical screening.'
        donation.status = 'REJECTED'
        donation.rejection_reason = reason
        donation.verified_by = request.user
        donation.save(update_fields=['status', 'rejection_reason', 'verified_by'])
        return JsonResponse({'success': True, 'message': 'Donation deferred/rejected.'})

    return JsonResponse({'success': False, 'message': 'Unsupported action.'}, status=400)


@csrf_exempt
@jwt_required
def hospital_camps_api(request):
    """List or create Blood Donation Camps from Hospital/Admin portal."""
    if not _require_hospital_or_admin(request.user):
        return JsonResponse({'success': False, 'message': 'Hospital or Admin access required.'}, status=403)

    my_hospital = _resolve_hospital_name(request.user) or 'Hemocare Partner Hospital'

    if request.method == 'GET':
        camps = BloodCamp.objects.all().order_by('-date')
        return JsonResponse({
            'success': True,
            'camps': [
                {
                    'id': str(c.id),
                    'name': c.name,
                    'organizer': c.organizer,
                    'city': c.city,
                    'address': c.address,
                    'date': c.date.isoformat(),
                    'start_time': c.start_time,
                    'end_time': c.end_time,
                    'contact': c.contact,
                    'target_units': c.target_units,
                    'registered_count': c.registered_donors.count(),
                }
                for c in camps
            ],
        })

    if request.method == 'POST':
        try:
            body = json.loads(request.body.decode('utf-8'))
        except Exception:
            body = request.POST.dict()

        name = (body.get('name') or '').strip()
        address = (body.get('address') or '').strip()
        city = (body.get('city') or request.user.city or 'Pune').strip()
        organizer = (body.get('organizer') or my_hospital).strip()
        contact = (body.get('contact') or request.user.phone or '+91-98220-11223').strip()
        raw_date = body.get('date')
        try:
            camp_date = datetime.strptime(str(raw_date)[:10], '%Y-%m-%d').date() if raw_date else date.today() + timedelta(days=7)
        except Exception:
            return JsonResponse({'success': False, 'message': 'Valid camp date (YYYY-MM-DD) is required.'}, status=400)

        if not name or not address:
            return JsonResponse({'success': False, 'message': 'Camp name and address are required.'}, status=400)

        try:
            target_units = max(10, int(body.get('target_units', 100)))
        except (TypeError, ValueError):
            target_units = 100

        camp = BloodCamp.objects.create(
            name=name,
            organizer=organizer,
            city=city,
            address=address,
            date=camp_date,
            start_time=(body.get('start_time') or '09:00 AM').strip(),
            end_time=(body.get('end_time') or '05:00 PM').strip(),
            contact=contact,
            target_units=target_units,
        )
        return JsonResponse({
            'success': True,
            'message': f'Blood donation camp "{camp.name}" published.',
            'camp': {
                'id': str(camp.id),
                'name': camp.name,
                'organizer': camp.organizer,
                'city': camp.city,
                'date': camp.date.isoformat(),
            },
        }, status=201)

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)


# =====================================================================
# 15. UNIFIED ADMIN SYSTEM CONSOLE APIS
# =====================================================================
def _require_superuser(user):
    return bool(user and user.is_authenticated and _is_admin_user(user))


@jwt_required
def superuser_dashboard_api(request):
    """Complete system visibility for Admin: logged-in users/hospitals, hospital directory, user registry, backend stats."""
    if not _require_superuser(request.user):
        return JsonResponse({'success': False, 'message': 'Admin privileges required.'}, status=403)

    ml_engine.load_models()
    _sync_doctor_users()
    sync_inventory_counts()

    all_users = list(User.objects.select_related('profile').order_by('-created_at'))
    all_docs = list(DoctorEntity.objects.all())
    all_reqs = list(BloodRequest.objects.select_related('requester').order_by('-created_at'))
    all_donations = list(Donation.objects.select_related('donor', 'camp').order_by('-created_at'))
    all_reports = list(PatientReport.objects.select_related('user').order_by('-created_at'))

    hospitals_list = []
    users_list = []
    logged_in_hospitals = []
    logged_in_users = []

    for u in all_users:
        prof = getattr(u, 'profile', None)
        last_login_iso = u.last_login.isoformat() if u.last_login else None
        date_joined_iso = u.date_joined.isoformat() if u.date_joined else None

        if u.role == 'HOSPITAL':
            hosp_name = _resolve_hospital_name(u)
            docs_count = sum(1 for d in all_docs if _hospital_matches(hosp_name, d.hospital_name))
            reqs_count = sum(1 for r in all_reqs if _hospital_matches(hosp_name, r.hospital_name))
            pending_count = sum(
                1 for r in all_reqs if _hospital_matches(hosp_name, r.hospital_name) and r.status == 'PENDING'
            )
            hosp_row = {
                'id': str(u.id),
                'username': u.username,
                'hospital_name': hosp_name,
                'gst_number': prof.gst_number if prof else '',
                'hospital_specialization': prof.hospital_specialization if prof else '',
                'email': u.email,
                'phone': u.phone or '',
                'city': u.city or '',
                'address': prof.address if prof else '',
                'is_active': u.is_active,
                'last_login': last_login_iso,
                'date_joined': date_joined_iso,
                'doctors_count': docs_count,
                'requests_count': reqs_count,
                'pending_requests_count': pending_count,
            }
            hospitals_list.append(hosp_row)
            if u.last_login:
                logged_in_hospitals.append(hosp_row)
        else:
            rep_count = sum(1 for r in all_reports if r.user_id == u.id)
            don_count = sum(1 for d in all_donations if d.donor_id == u.id)
            user_row = {
                'id': str(u.id),
                'username': u.username,
                'name': u.get_full_name() or u.username,
                'email': u.email,
                'role': u.role,
                'is_superuser': u.is_superuser,
                'is_active': u.is_active,
                'blood_group': u.blood_group or '',
                'phone': u.phone or '',
                'city': u.city or '',
                'bmi': prof.bmi if prof else None,
                'reports_count': rep_count,
                'donations_count': don_count,
                'last_login': last_login_iso,
                'date_joined': date_joined_iso,
            }
            users_list.append(user_row)
            if u.last_login:
                logged_in_users.append(user_row)

    logged_in_hospitals.sort(key=lambda x: x['last_login'] or '', reverse=True)
    logged_in_users.sort(key=lambda x: x['last_login'] or '', reverse=True)

    table_counts = {
        'users_total': len(users_list),
        'hospitals_total': len(hospitals_list),
        'doctors_total': len(all_docs),
        'blood_inventory_groups': BloodInventory.objects.count(),
        'blood_units_available': BloodUnit.objects.filter(status='AVAILABLE').count(),
        'blood_requests_total': len(all_reqs),
        'donations_total': len(all_donations),
        'blood_camps_total': BloodCamp.objects.count(),
        'lab_reports_total': len(all_reports),
        'meetings_total': PatientMeeting.objects.count(),
        'medicine_orders_total': MedicineOrderRecord.objects.count(),
        'notifications_total': Notification.objects.count(),
        'chat_sessions_total': ChatSession.objects.count(),
        'chat_messages_total': ChatMessage.objects.count(),
    }

    symptom_classes = (
        len(getattr(ml_engine.SYMPTOM_MODEL, 'classes_', []))
        if ml_engine.SYMPTOM_MODEL is not None
        else 0
    )

    return JsonResponse({
        'success': True,
        'backend_info': {
            'database_engine': connection.vendor,
            'debug_mode': bool(settings.DEBUG),
            'timezone': settings.TIME_ZONE,
            'django_timestamp': timezone.now().isoformat(),
            'ml_blood_model_loaded': ml_engine.BLOOD_MODEL is not None,
            'ml_symptom_model_loaded': ml_engine.SYMPTOM_MODEL is not None,
            'ml_symptom_classes': symptom_classes,
            'table_counts': table_counts,
        },
        'logged_in_hospitals': logged_in_hospitals,
        'logged_in_users': logged_in_users,
        'hospitals_list': hospitals_list,
        'users_list': users_list,
        'recent_requests': [_serialize_hospital_request(r, request.user) for r in all_reqs[:15]],
        'recent_donations': [
            {
                'id': str(d.id),
                'donor_name': d.donor.get_full_name() or d.donor.username,
                'blood_group': d.blood_group,
                'units_donated': d.units_donated,
                'donation_date': d.donation_date.isoformat(),
                'status': d.status,
            }
            for d in all_donations[:15]
        ],
    })


@csrf_exempt
@jwt_required
def superuser_toggle_user_active_api(request, user_id):
    """Activate or suspend any user or hospital account."""
    if request.method not in ('POST', 'PATCH'):
        return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
    if not _require_superuser(request.user):
        return JsonResponse({'success': False, 'message': 'Admin privileges required.'}, status=403)

    target = User.objects.filter(id=user_id).first()
    if not target:
        return JsonResponse({'success': False, 'message': 'Account not found.'}, status=404)
    if str(target.id) == str(request.user.id):
        return JsonResponse({'success': False, 'message': 'Cannot suspend your own active Admin account.'}, status=400)

    target.is_active = not target.is_active
    target.save(update_fields=['is_active'])
    return JsonResponse({
        'success': True,
        'is_active': target.is_active,
        'message': f"Account '{target.email}' is now {'Active' if target.is_active else 'Suspended'}.",
    })
