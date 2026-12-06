from django.shortcuts import render, redirect
from django.contrib.auth import login, logout, update_session_auth_hash, get_user_model
from django.contrib.auth.forms import AuthenticationForm, PasswordChangeForm
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.core import signing
import hashlib
from .forms import UserRegistrationForm, UserProfileForm
from .models import UserProfile
from bloodbank.models import BloodInventory, BloodCamp, BloodRequest, Donation, sync_inventory_counts
from telemetry.models import LabReport, VitalsLog
from consultations.models import Appointment, Doctor
from pharmacy.models import MedicineOrder, Medicine
from datetime import date

def home_view(request):
    sync_inventory_counts()
    inventory = BloodInventory.objects.all().order_by('blood_group')
    upcoming_camps = BloodCamp.objects.filter(date__gte=date.today()).order_by('date')[:3]
    doctors = Doctor.objects.all()[:4]
    medicines = Medicine.objects.all()[:4]
    recent_emergency = BloodRequest.objects.filter(urgency__in=['URGENT', 'CRITICAL'], status__in=['PENDING', 'APPROVED']).order_by('-created_at')[:3]

    total_donors = Donation.objects.filter(status='COMPLETED').values('donor').distinct().count()
    total_units_stocked = sum(i.units_available for i in inventory)

    context = {
        'inventory': inventory,
        'upcoming_camps': upcoming_camps,
        'doctors': doctors,
        'medicines': medicines,
        'recent_emergency': recent_emergency,
        'total_donors': total_donors,
        'total_units_stocked': total_units_stocked,
    }
    return render(request, 'home.html', context)


def register_view(request):
    if request.user.is_authenticated:
        return redirect('dashboard')

    if request.method == 'POST':
        form = UserRegistrationForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            messages.success(request, f"Welcome to Hemocare, {user.first_name}! Your account as {user.get_role_display()} is ready.")
            return redirect('dashboard')
        else:
            messages.error(request, "Please correct the errors in the form below.")
    else:
        form = UserRegistrationForm()

    return render(request, 'accounts/register.html', {'form': form})


def login_view(request):
    if request.user.is_authenticated:
        return redirect('dashboard')

    if request.method == 'POST':
        post_data = request.POST.copy()
        identifier = (post_data.get('username') or '').strip()
        if '@' in identifier:
            from django.contrib.auth import get_user_model
            matched = get_user_model().objects.filter(email__iexact=identifier).first()
            if matched:
                post_data['username'] = matched.username

        form = AuthenticationForm(request, data=post_data)
        if form.is_valid():
            user = form.get_user()
            login(request, user)
            messages.success(request, f"Signed in successfully as {user.get_full_name() or user.username} ({user.get_role_display()})")
            return redirect('dashboard')
        else:
            messages.error(request, "Invalid username/email or password. Please try again.")
    else:
        form = AuthenticationForm()

    return render(request, 'accounts/login.html', {'form': form})


def logout_view(request):
    logout(request)
    messages.info(request, "You have been logged out of Hemocare.")
    return redirect('home')


@login_required
def profile_view(request):
    profile, created = UserProfile.objects.get_or_create(user=request.user)
    if request.method == 'POST' and request.POST.get('action') == 'change_password':
        form = UserProfileForm(instance=profile)
        pw_form = PasswordChangeForm(request.user, request.POST)
        if pw_form.is_valid():
            user = pw_form.save()
            update_session_auth_hash(request, user)
            messages.success(request, "Your password has been changed successfully.")
            return redirect('profile')
        else:
            messages.error(request, "Please correct the password errors below.")
    elif request.method == 'POST':
        form = UserProfileForm(request.POST, instance=profile)
        pw_form = PasswordChangeForm(request.user)
        if form.is_valid():
            form.save()
            messages.success(request, "Your medical profile and vital parameters have been updated successfully.")
            return redirect('profile')
    else:
        form = UserProfileForm(instance=profile)
        pw_form = PasswordChangeForm(request.user)

    return render(request, 'accounts/profile.html', {'form': form, 'pw_form': pw_form, 'profile': profile})


def forgot_password_view(request):
    if request.user.is_authenticated:
        return redirect('dashboard')

    reset_token = None
    masked_account = None
    step = 'request'

    if request.method == 'POST':
        action = request.POST.get('action', 'request')
        if action == 'request':
            identifier = (request.POST.get('identifier') or '').strip()
            UserModel = get_user_model()
            user = UserModel.objects.filter(email__iexact=identifier).first() or UserModel.objects.filter(username__iexact=identifier).first()
            if not user:
                messages.error(request, "No account found matching that email or username.")
            else:
                pw_fp = hashlib.sha256(user.password.encode('utf-8')).hexdigest()[:12]
                signer = signing.TimestampSigner(salt='hemocare-password-reset')
                reset_token = signer.sign_object({'uid': user.id, 'fp': pw_fp})
                masked_account = user.email or user.username
                from api.email_service import send_user_email
                sent_ok, _ = send_user_email(
                    user,
                    'Hemocare Password Reset Token',
                    f'Use this 15-minute reset token to set a new password:\n\n{reset_token}\n',
                )
                step = 'reset'
                messages.info(
                    request,
                    "Reset token emailed to your inbox. Enter it with your new password below."
                    if sent_ok
                    else "One-time 15-minute reset token generated. Enter your new password below.",
                )
        elif action == 'reset':
            step = 'reset'
            token = (request.POST.get('token') or '').strip()
            new_pw = request.POST.get('new_password') or ''
            confirm_pw = request.POST.get('confirm_password') or ''
            reset_token = token
            if len(new_pw) < 6:
                messages.error(request, "New password must be at least 6 characters long.")
            elif new_pw != confirm_pw:
                messages.error(request, "Passwords do not match.")
            else:
                try:
                    signer = signing.TimestampSigner(salt='hemocare-password-reset')
                    payload = signer.unsign_object(token, max_age=900)
                    user = get_user_model().objects.filter(id=payload.get('uid')).first()
                    expected_fp = hashlib.sha256(user.password.encode('utf-8')).hexdigest()[:12] if user else None
                    if not user or payload.get('fp') != expected_fp:
                        messages.error(request, "Invalid or already used reset token.")
                    else:
                        user.set_password(new_pw)
                        user.save()
                        messages.success(request, "Password reset successful! Sign in with your new password.")
                        return redirect('login')
                except signing.SignatureExpired:
                    messages.error(request, "Reset token expired. Please request a new one.")
                except Exception:
                    messages.error(request, "Invalid reset token.")

    return render(request, 'accounts/password_reset.html', {
        'step': step,
        'reset_token': reset_token,
        'masked_account': masked_account,
    })


@login_required
def dashboard_dispatcher_view(request):
    user = request.user
    if user.role == 'ADMIN' or user.is_superuser:
        return redirect('admin_command_center')
    elif user.role == 'DONOR':
        return redirect('donor_dashboard')
    elif user.role == 'DOCTOR':
        return redirect('doctor_dashboard')
    else: # PATIENT default
        return redirect('patient_dashboard')


@login_required
def patient_dashboard_view(request):
    user = request.user
    if user.role not in ['PATIENT', 'ADMIN'] and not user.is_superuser:
        return redirect('dashboard')
    profile, _ = UserProfile.objects.get_or_create(user=user)
    recent_reports = LabReport.objects.filter(patient=user).order_by('-test_date', '-created_at')[:3]
    latest_vitals = VitalsLog.objects.filter(patient=user).order_by('-recorded_at').first()
    my_requests = BloodRequest.objects.filter(requester=user).order_by('-created_at')[:4]
    upcoming_appointments = Appointment.objects.filter(
        patient=user, appointment_date__gte=date.today(), status='SCHEDULED'
    ).order_by('appointment_date')[:3]
    recent_orders = MedicineOrder.objects.filter(patient=user).order_by('-created_at')[:3]

    latest_report = recent_reports[0] if recent_reports else None

    context = {
        'profile': profile,
        'recent_reports': recent_reports,
        'latest_report': latest_report,
        'latest_vitals': latest_vitals,
        'my_requests': my_requests,
        'upcoming_appointments': upcoming_appointments,
        'recent_orders': recent_orders,
    }
    return render(request, 'dashboard/patient_dashboard.html', context)


@login_required
def donor_dashboard_view(request):
    user = request.user
    if user.role not in ['DONOR', 'ADMIN'] and not user.is_superuser:
        return redirect('dashboard')
    profile, _ = UserProfile.objects.get_or_create(user=user)
    donations = Donation.objects.filter(donor=user).order_by('-donation_date', '-created_at')
    completed_donations = donations.filter(status='COMPLETED')
    total_donations = completed_donations.count()
    lives_saved = total_donations * 3 # Standard clinical metric: 1 unit saves up to 3 lives

    # 56-day donation interval calculation
    last_donation = completed_donations.first()
    is_eligible = True
    days_remaining = 0

    if last_donation:
        delta_days = (date.today() - last_donation.donation_date).days
        if delta_days < 56:
            is_eligible = False
            days_remaining = 56 - delta_days
    elif profile.last_donation_date:
        delta_days = (date.today() - profile.last_donation_date).days
        if delta_days < 56:
            is_eligible = False
            days_remaining = 56 - delta_days

    total_attempts = donations.exclude(status='PENDING').count()
    reliability_score = round((total_donations / total_attempts) * 100) if total_attempts > 0 else 100

    upcoming_camps = BloodCamp.objects.filter(date__gte=date.today()).order_by('date')[:4]
    urgent_requests = BloodRequest.objects.filter(status__in=['PENDING', 'APPROVED']).order_by('-created_at')[:4]

    context = {
        'profile': profile,
        'donations': donations,
        'total_donations': total_donations,
        'lives_saved': lives_saved,
        'is_eligible': is_eligible,
        'days_remaining': days_remaining,
        'reliability_score': reliability_score,
        'upcoming_camps': upcoming_camps,
        'urgent_requests': urgent_requests,
    }
    return render(request, 'dashboard/donor_dashboard.html', context)


@login_required
def doctor_dashboard_view(request):
    user = request.user
    if user.role not in ['DOCTOR', 'ADMIN'] and not user.is_superuser:
        messages.error(request, "Access restricted to registered medical specialists.")
        return redirect('dashboard')

    try:
        doctor = user.doctor_profile
    except Doctor.DoesNotExist:
        doctor = Doctor.objects.create(user=user, specialty='GENERAL_PHYSICIAN')

    today_appointments = Appointment.objects.filter(
        doctor=doctor, appointment_date=date.today()
    ).exclude(status='CANCELLED').order_by('appointment_time')
    upcoming_appointments = Appointment.objects.filter(
        doctor=doctor, appointment_date__gt=date.today()
    ).exclude(status='CANCELLED').order_by('appointment_date')
    recent_patient_reports = LabReport.objects.all().order_by('-test_date', '-created_at')[:6]

    context = {
        'doctor': doctor,
        'today_appointments': today_appointments,
        'upcoming_appointments': upcoming_appointments,
        'recent_patient_reports': recent_patient_reports,
    }
    return render(request, 'dashboard/doctor_dashboard.html', context)
