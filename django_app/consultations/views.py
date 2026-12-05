from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_POST
from django.contrib import messages
from .models import Doctor, Appointment, ConsultationMessage
from .forms import AppointmentBookingForm, DoctorPrescriptionForm
from datetime import date

def doctor_list_view(request):
    specialty_filter = request.GET.get('specialty', '')
    if specialty_filter:
        doctors = Doctor.objects.filter(specialty=specialty_filter)
    else:
        doctors = Doctor.objects.all()

    specialties = Doctor.SPECIALTY_CHOICES
    return render(request, 'consultations/doctor_list.html', {
        'doctors': doctors,
        'specialties': specialties,
        'selected_specialty': specialty_filter
    })


@login_required
def book_appointment_view(request, doctor_id):
    doctor = get_object_or_404(Doctor, pk=doctor_id)
    if request.method == 'POST':
        form = AppointmentBookingForm(request.POST)
        if form.is_valid():
            appointment = form.save(commit=False)
            appointment.patient = request.user
            appointment.doctor = doctor
            appointment.meeting_link = f"https://meet.google.com/hmo-{doctor.id}-{request.user.id}"
            appointment.save()
            messages.success(request, f"Appointment booked with Dr. {doctor.user.get_full_name() or doctor.user.username} for {appointment.appointment_date} at {appointment.appointment_time}!")
            return redirect('my_appointments')
    else:
        initial = {'appointment_date': date.today()}
        form = AppointmentBookingForm(initial=initial)

    return render(request, 'consultations/book_appointment.html', {'form': form, 'doctor': doctor})


@login_required
def my_appointments_view(request):
    appointments = Appointment.objects.filter(patient=request.user).order_by('-appointment_date')
    return render(request, 'consultations/my_appointments.html', {'appointments': appointments})


@login_required
def doctor_appointments_view(request):
    try:
        doctor = request.user.doctor_profile
    except Doctor.DoesNotExist:
        messages.error(request, "Only registered doctors have access to this portal.")
        return redirect('dashboard')

    appointments = Appointment.objects.filter(doctor=doctor).order_by('-appointment_date')
    return render(request, 'consultations/doctor_appointments.html', {'appointments': appointments, 'doctor': doctor})


@login_required
def appointment_detail_view(request, pk):
    appointment = get_object_or_404(Appointment, pk=pk)

    # Permission check: patient or doctor
    is_doctor = (hasattr(request.user, 'doctor_profile') and request.user.doctor_profile == appointment.doctor)
    is_patient = (request.user == appointment.patient)
    is_admin = (request.user.role == 'ADMIN' or request.user.is_superuser)

    if not (is_doctor or is_patient or is_admin):
        messages.error(request, "Unauthorized to view this consultation.")
        return redirect('dashboard')

    if request.method == 'POST' and request.POST.get('action') == 'send_message':
        msg_text = request.POST.get('chat_message', '').strip()
        if msg_text:
            receiver = appointment.patient if is_doctor else appointment.doctor.user
            ConsultationMessage.objects.create(
                appointment=appointment,
                sender=request.user,
                receiver=receiver,
                message=msg_text,
            )
            messages.success(request, "Message sent.")
        return redirect('appointment_detail', pk=pk)

    if is_doctor and request.method == 'POST':
        form = DoctorPrescriptionForm(request.POST, instance=appointment)
        if form.is_valid():
            form.save()
            messages.success(request, "Prescription and consultation records updated.")
            return redirect('appointment_detail', pk=pk)
    else:
        form = DoctorPrescriptionForm(instance=appointment) if is_doctor else None

    chat_messages = appointment.messages.select_related('sender').order_by('sent_at')

    return render(request, 'consultations/appointment_detail.html', {
        'appointment': appointment,
        'form': form,
        'is_doctor': is_doctor,
        'chat_messages': chat_messages,
    })


@login_required
@require_POST
def cancel_appointment_view(request, pk):
    appointment = get_object_or_404(Appointment, pk=pk)
    is_doctor = (hasattr(request.user, 'doctor_profile') and request.user.doctor_profile == appointment.doctor)
    is_patient = (request.user == appointment.patient)
    is_admin = (request.user.role == 'ADMIN' or request.user.is_superuser)

    if not (is_doctor or is_patient or is_admin):
        messages.error(request, "Unauthorized action.")
        return redirect('dashboard')

    if appointment.status == 'SCHEDULED':
        appointment.status = 'CANCELLED'
        appointment.save(update_fields=['status'])
        messages.info(request, f"Consultation #{appointment.id} has been cancelled.")
    return redirect('appointment_detail', pk=pk)
