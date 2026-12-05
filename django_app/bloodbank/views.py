from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_POST
from django.contrib import messages
from django.http import HttpResponse
from django.db import transaction
from django.utils import timezone
from datetime import date, timedelta
import io
import uuid

from .models import (
    BloodInventory, BloodCamp, BloodUnit, Donation, BloodRequest,
    COMPATIBILITY_MATRIX, sync_inventory_counts
)
from .forms import BloodRequestForm, DonationBookingForm, BloodCampForm
from accounts.models import UserProfile
from pharmacy.models import MedicineOrder


def _is_admin(user):
    return user.role == 'ADMIN' or user.is_superuser or user.is_staff


def blood_inventory_view(request):
    sync_inventory_counts()
    inventories = BloodInventory.objects.all().order_by('blood_group')
    total_units = sum(i.units_available for i in inventories)
    critical_count = sum(1 for i in inventories if i.get_status() in ['CRITICAL', 'OUT_OF_STOCK'])
    recent_units = BloodUnit.objects.filter(
        status='AVAILABLE', expiry_date__gte=date.today()
    ).order_by('expiry_date')[:8]

    context = {
        'inventories': inventories,
        'total_units': total_units,
        'critical_count': critical_count,
        'recent_units': recent_units,
        'compatibility_matrix': COMPATIBILITY_MATRIX,
    }
    return render(request, 'bloodbank/inventory_list.html', context)


@login_required
def request_blood_view(request):
    if request.method == 'POST':
        form = BloodRequestForm(request.POST)
        if form.is_valid():
            blood_req = form.save(commit=False)
            blood_req.requester = request.user
            blood_req.save()
            messages.success(request, f"Emergency Blood Requisition #{blood_req.id} for {blood_req.patient_name} ({blood_req.get_blood_group_display()}) has been submitted to the Emergency Command Center.")
            return redirect('request_detail', pk=blood_req.id)
    else:
        initial = {}
        if request.user.blood_group:
            initial['blood_group'] = request.user.blood_group
        initial['patient_name'] = request.user.get_full_name() or request.user.username
        form = BloodRequestForm(initial=initial)

    return render(request, 'bloodbank/request_blood.html', {'form': form})


@login_required
def request_detail_view(request, pk):
    blood_req = get_object_or_404(BloodRequest, pk=pk)
    compatible_groups = blood_req.get_compatible_donor_groups()
    compatible_inventory = BloodInventory.objects.filter(blood_group__in=compatible_groups)

    context = {
        'req': blood_req,
        'compatible_groups': compatible_groups,
        'compatible_inventory': compatible_inventory,
    }
    return render(request, 'bloodbank/request_detail.html', context)


def camps_list_view(request):
    camps = BloodCamp.objects.filter(date__gte=date.today()).order_by('date')
    past_camps = BloodCamp.objects.filter(date__lt=date.today()).order_by('-date')[:3]
    return render(request, 'bloodbank/camps_list.html', {'camps': camps, 'past_camps': past_camps})


@login_required
def register_camp_view(request, pk):
    camp = get_object_or_404(BloodCamp, pk=pk)
    if request.user in camp.registered_donors.all():
        camp.registered_donors.remove(request.user)
        messages.info(request, f"You have unregistered from {camp.name}.")
    else:
        camp.registered_donors.add(request.user)
        messages.success(request, f"Registered successfully for {camp.name} on {camp.date}. Thank you for supporting Pune's blood reserve!")
    return redirect('camps_list')


@login_required
def donate_blood_view(request):
    user = request.user
    profile, _ = UserProfile.objects.get_or_create(user=user)

    # 56-day rule check
    last_donation = Donation.objects.filter(donor=user, status='COMPLETED').order_by('-donation_date').first()
    if last_donation:
        days_since = (date.today() - last_donation.donation_date).days
        if days_since < 56:
            messages.warning(request, f"Clinical Deferral: 56-day cooldown interval required between blood donations. You can donate again in {56 - days_since} day(s).")
            return redirect('donor_dashboard' if user.role == 'DONOR' else 'dashboard')

    if request.method == 'POST':
        form = DonationBookingForm(request.POST)
        if form.is_valid():
            donation = form.save(commit=False)
            donation.donor = user
            donation.status = 'PENDING'
            donation.certificate_number = f"HEMO-PUNE-{date.today().year}-{uuid.uuid4().hex[:6].upper()}"
            donation.save()
            messages.success(request, f"Donation appointment scheduled! Certificate #{donation.certificate_number} will be activated upon clinical verification.")
            return redirect('donor_dashboard' if user.role == 'DONOR' else 'dashboard')
    else:
        initial = {
            'blood_group': user.blood_group or 'O_POS',
            'donation_date': date.today()
        }
        form = DonationBookingForm(initial=initial)

    return render(request, 'bloodbank/donate_blood.html', {'form': form})


@login_required
def donor_certificate_view(request):
    user = request.user
    latest_donation = Donation.objects.filter(donor=user, status='COMPLETED').order_by('-donation_date').first()
    all_donations = Donation.objects.filter(donor=user, status='COMPLETED').order_by('-donation_date')

    context = {
        'donor': user,
        'donation': latest_donation,
        'all_donations': all_donations,
        'total_units': all_donations.count(),
    }
    return render(request, 'bloodbank/donor_certificate.html', context)


@login_required
def donor_certificate_pdf_view(request):
    """Generate a downloadable PDF Appreciation Certificate using ReportLab."""
    from reportlab.lib.pagesizes import landscape, A4
    from reportlab.lib import colors
    from reportlab.pdfgen import canvas

    user = request.user
    donation = Donation.objects.filter(donor=user, status='COMPLETED').order_by('-donation_date').first()
    if not donation:
        messages.warning(request, "Complete at least one verified blood donation to download a certificate.")
        return redirect('donor_certificate')

    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=landscape(A4))
    width, height = landscape(A4)

    # Border frame
    p.setStrokeColor(colors.HexColor('#e11d48'))
    p.setLineWidth(6)
    p.rect(28, 28, width - 56, height - 56)
    p.setLineWidth(1.5)
    p.rect(38, 38, width - 76, height - 76)

    # Header
    p.setFillColor(colors.HexColor('#e11d48'))
    p.setFont('Helvetica-Bold', 14)
    p.drawCentredString(width / 2, height - 90, 'PUNE CENTRAL BLOOD TRANSFUSION CENTRE • HEMOCARE')

    p.setFillColor(colors.HexColor('#0f172a'))
    p.setFont('Times-Bold', 34)
    p.drawCentredString(width / 2, height - 145, 'Certificate of Appreciation')

    p.setFillColor(colors.HexColor('#475569'))
    p.setFont('Helvetica', 14)
    p.drawCentredString(width / 2, height - 195, 'This certificate is proudly presented to')

    donor_name = user.get_full_name() or user.username
    p.setFillColor(colors.HexColor('#e11d48'))
    p.setFont('Times-Bold', 28)
    p.drawCentredString(width / 2, height - 240, donor_name)

    p.setFillColor(colors.HexColor('#334155'))
    p.setFont('Helvetica', 13)
    blood_display = donation.get_blood_group_display()
    p.drawCentredString(
        width / 2,
        height - 290,
        f'In recognition of selfless voluntary blood donation ({blood_display}, {donation.units_donated} Unit)'
    )
    p.drawCentredString(
        width / 2,
        height - 312,
        'helping sustain life-saving blood reserves across Pune medical centres.'
    )

    # Footer Metadata
    p.setFont('Helvetica-Bold', 12)
    p.setFillColor(colors.HexColor('#0f172a'))
    p.drawCentredString(width * 0.22, 115, donation.donation_date.strftime('%d %b %Y'))
    p.drawCentredString(width * 0.50, 115, donation.certificate_number or f'HEMO-{donation.id}')
    p.drawCentredString(width * 0.78, 115, 'Dr. Rajesh Sharma, MD')

    p.setFont('Helvetica', 10)
    p.setFillColor(colors.HexColor('#64748b'))
    p.drawCentredString(width * 0.22, 98, 'Donation Date')
    p.drawCentredString(width * 0.50, 98, 'Verified Certificate ID')
    p.drawCentredString(width * 0.78, 98, 'Chief Medical Officer (SPPU)')

    p.showPage()
    p.save()
    buffer.seek(0)

    response = HttpResponse(buffer.getvalue(), content_type='application/pdf')
    filename = f"Hemocare_Certificate_{donation.certificate_number or donation.id}.pdf"
    response['Content-Disposition'] = f'attachment; filename="{filename}"'
    return response


@login_required
def admin_command_center_view(request):
    if not _is_admin(request.user):
        messages.error(request, "Access restricted to Hospital / Blood Bank Administrators.")
        return redirect('dashboard')

    sync_inventory_counts()
    inventories = BloodInventory.objects.all().order_by('blood_group')
    pending_requests = BloodRequest.objects.filter(status__in=['PENDING', 'APPROVED']).order_by('-created_at')
    fulfilled_requests = BloodRequest.objects.filter(status='FULFILLED').order_by('-fulfilled_at')[:5]
    pending_donations = Donation.objects.filter(status='PENDING').order_by('-created_at')
    fefo_units = BloodUnit.objects.filter(
        status='AVAILABLE', expiry_date__gte=date.today()
    ).order_by('expiry_date')[:15]
    expired_units_count = BloodUnit.objects.filter(status='EXPIRED').count()
    active_orders = MedicineOrder.objects.exclude(
        delivery_status__in=['DELIVERED', 'CANCELLED']
    ).order_by('-created_at')[:10]
    camp_form = BloodCampForm()

    total_units = sum(i.units_available for i in inventories)
    critical_alerts = [i for i in inventories if i.get_status() in ['CRITICAL', 'OUT_OF_STOCK']]

    context = {
        'inventories': inventories,
        'total_units': total_units,
        'critical_alerts': critical_alerts,
        'pending_requests': pending_requests,
        'fulfilled_requests': fulfilled_requests,
        'pending_donations': pending_donations,
        'fefo_units': fefo_units,
        'expired_units_count': expired_units_count,
        'active_orders': active_orders,
        'order_status_choices': MedicineOrder.STATUS_CHOICES,
        'camp_form': camp_form,
    }
    return render(request, 'dashboard/admin_dashboard.html', context)


@login_required
@require_POST
def admin_fulfill_request_view(request, pk):
    """FEFO (First-Expiry-First-Out) Automated Batch Allocation & Fulfillment"""
    if not _is_admin(request.user):
        messages.error(request, "Unauthorized action.")
        return redirect('dashboard')

    blood_req = get_object_or_404(BloodRequest, pk=pk)
    if blood_req.status == 'FULFILLED':
        messages.info(request, "This request has already been fulfilled.")
        return redirect('admin_command_center')
    if blood_req.status == 'REJECTED':
        messages.warning(request, "Rejected requests cannot be fulfilled.")
        return redirect('admin_command_center')

    needed_units = blood_req.units_requested
    compatible_groups = blood_req.get_compatible_donor_groups()

    with transaction.atomic():
        sync_inventory_counts()
        # First-Expiry-First-Out (FEFO) query ordered by earliest expiry_date
        available_units = list(
            BloodUnit.objects.select_for_update().filter(
                blood_group__in=compatible_groups,
                status='AVAILABLE',
                expiry_date__gte=date.today()
            ).order_by('expiry_date', 'id')[:needed_units]
        )

        if len(available_units) < needed_units:
            messages.error(
                request,
                f"Insufficient compatible blood units! Required: {needed_units}, Available in FEFO cold storage: {len(available_units)}. Please launch donor callout."
            )
            return redirect('admin_command_center')

        # Allocate units and update stock
        for unit in available_units:
            unit.status = 'DISPATCHED'
            unit.save(update_fields=['status'])
            blood_req.fulfilled_units.add(unit)

        blood_req.status = 'FULFILLED'
        blood_req.fulfilled_at = timezone.now()
        blood_req.save(update_fields=['status', 'fulfilled_at'])
        sync_inventory_counts()

    messages.success(request, f"Requisition #{blood_req.id} FULFILLED successfully via FEFO Batch Allocation! {needed_units} unit(s) dispatched to {blood_req.hospital_name}.")
    return redirect('admin_command_center')


@login_required
@require_POST
def admin_reject_request_view(request, pk):
    if not _is_admin(request.user):
        messages.error(request, "Unauthorized action.")
        return redirect('dashboard')

    blood_req = get_object_or_404(BloodRequest, pk=pk)
    if blood_req.status == 'FULFILLED':
        messages.warning(request, "Already fulfilled requisitions cannot be rejected.")
        return redirect('admin_command_center')

    blood_req.status = 'REJECTED'
    blood_req.save(update_fields=['status'])
    messages.info(request, f"Requisition #{blood_req.id} for {blood_req.patient_name} marked as Rejected.")
    return redirect('admin_command_center')


@login_required
@require_POST
def admin_approve_donation_view(request, pk):
    if not _is_admin(request.user):
        messages.error(request, "Unauthorized action.")
        return redirect('dashboard')

    donation = get_object_or_404(Donation, pk=pk)
    if donation.status == 'COMPLETED':
        messages.info(request, "Donation has already been approved.")
        return redirect('admin_command_center')

    with transaction.atomic():
        donation.status = 'COMPLETED'
        donation.verified_by = request.user
        donation.save(update_fields=['status', 'verified_by'])

        # Create traceable FEFO unit
        for _ in range(donation.units_donated):
            BloodUnit.objects.create(
                blood_group=donation.blood_group,
                collected_date=donation.donation_date,
                expiry_date=donation.donation_date + timedelta(days=42),
                donor=donation.donor,
                camp=donation.camp,
                status='AVAILABLE',
                storage_location=f"Bay {donation.get_blood_group_display()[:2]}-New"
            )

        sync_inventory_counts()

        # Update donor's last donation date in profile
        profile, _ = UserProfile.objects.get_or_create(user=donation.donor)
        profile.last_donation_date = donation.donation_date
        profile.save()

    messages.success(request, f"Donation verified! Stock updated (+{donation.units_donated} Unit of {donation.get_blood_group_display()}) and Certificate #{donation.certificate_number} issued to {donation.donor.get_full_name() or donation.donor.username}.")
    return redirect('admin_command_center')


@login_required
@require_POST
def admin_reject_donation_view(request, pk):
    if not _is_admin(request.user):
        messages.error(request, "Unauthorized action.")
        return redirect('dashboard')

    donation = get_object_or_404(Donation, pk=pk)
    if donation.status == 'COMPLETED':
        messages.warning(request, "Completed donations cannot be deferred.")
        return redirect('admin_command_center')

    reason = request.POST.get('rejection_reason', '').strip() or 'Deferred during clinical screening.'
    donation.status = 'REJECTED'
    donation.rejection_reason = reason
    donation.verified_by = request.user
    donation.save(update_fields=['status', 'rejection_reason', 'verified_by'])
    messages.info(request, f"Donation #{donation.id} marked as Deferred / Rejected.")
    return redirect('admin_command_center')


@login_required
@require_POST
def admin_create_camp_view(request):
    if not _is_admin(request.user):
        messages.error(request, "Unauthorized action.")
        return redirect('dashboard')

    form = BloodCampForm(request.POST)
    if form.is_valid():
        camp = form.save()
        messages.success(request, f"Blood Donation Camp '{camp.name}' scheduled for {camp.date}.")
    else:
        messages.error(request, "Please provide valid camp details (check date and required fields).")
    return redirect('admin_command_center')


@login_required
@require_POST
def admin_update_order_status_view(request, pk):
    if not _is_admin(request.user):
        messages.error(request, "Unauthorized action.")
        return redirect('dashboard')

    order = get_object_or_404(MedicineOrder, pk=pk)
    new_status = request.POST.get('delivery_status')
    valid_statuses = {code for code, _ in MedicineOrder.STATUS_CHOICES}
    if new_status in valid_statuses:
        order.delivery_status = new_status
        order.save(update_fields=['delivery_status', 'updated_at'])
        messages.success(request, f"Order #{order.order_number} updated to {order.get_delivery_status_display()}.")
    else:
        messages.error(request, "Invalid order delivery status.")
    return redirect('admin_command_center')
