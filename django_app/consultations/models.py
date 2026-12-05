from django.db import models
from django.conf import settings
from datetime import date

class Doctor(models.Model):
    SPECIALTY_CHOICES = (
        ('HEMATOLOGIST', 'Hematologist & Bone Marrow Specialist'),
        ('TRANSFUSION_MEDICINE', 'Transfusion Medicine Specialist'),
        ('ONCOLOGIST', 'Medical Oncologist'),
        ('PEDIATRIC_HEMATOLOGY', 'Pediatric Hematologist'),
        ('GENERAL_PHYSICIAN', 'General Physician'),
    )

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='doctor_profile')
    specialty = models.CharField(max_length=50, choices=SPECIALTY_CHOICES, default='HEMATOLOGIST')
    hospital_name = models.CharField(max_length=200, default='Ruby Hall Clinic / Sahyadri Hospital, Pune')
    experience_years = models.PositiveIntegerField(default=8)
    qualification = models.CharField(max_length=150, default='MBBS, MD (Medicine), DM (Clinical Hematology)')
    consultation_fee = models.DecimalField(max_digits=8, decimal_places=2, default=800.00)
    city = models.CharField(max_length=100, default='Pune')
    bio = models.TextField(blank=True, null=True)
    is_available_today = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Dr. {self.user.get_full_name() or self.user.username} - {self.get_specialty_display()}"


class Appointment(models.Model):
    CONSULTATION_TYPE_CHOICES = (
        ('VIDEO', 'HD Video Teleconsultation'),
        ('IN_PERSON', 'In-Clinic Physical Consultation'),
        ('AUDIO', 'Audio Call Consultation'),
    )
    STATUS_CHOICES = (
        ('SCHEDULED', 'Confirmed & Scheduled'),
        ('COMPLETED', 'Completed'),
        ('CANCELLED', 'Cancelled'),
    )

    patient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='patient_appointments')
    doctor = models.ForeignKey(Doctor, on_delete=models.CASCADE, related_name='doctor_appointments')
    appointment_date = models.DateField(default=date.today)
    appointment_time = models.CharField(max_length=50, default='10:30 AM - 11:00 AM')
    consultation_type = models.CharField(max_length=20, choices=CONSULTATION_TYPE_CHOICES, default='VIDEO')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='SCHEDULED')
    patient_notes = models.TextField(blank=True, null=True, help_text="Symptoms, reason for consultation")
    doctor_prescription = models.TextField(blank=True, null=True, help_text="Doctor's clinical advice and prescribed medicines")
    meeting_link = models.URLField(blank=True, null=True, default='https://meet.google.com/hmo-care-pune')
    created_at = models.DateTimeField(auto_now_add=True)

    def is_upcoming(self):
        return self.appointment_date >= date.today() and self.status == 'SCHEDULED'

    def __str__(self):
        return f"Appointment #{self.id}: {self.patient.username} with {self.doctor} on {self.appointment_date}"


class ConsultationMessage(models.Model):
    appointment = models.ForeignKey(Appointment, on_delete=models.CASCADE, related_name='messages', null=True, blank=True)
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sent_messages')
    receiver = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='received_messages')
    message = models.TextField()
    sent_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    def __str__(self):
        return f"Msg from {self.sender.username} to {self.receiver.username} at {self.sent_at}"
