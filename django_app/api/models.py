from django.db import models
from django.conf import settings
import uuid

class DoctorEntity(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='doctor_entity',
    )
    name = models.CharField(max_length=200)
    specialty = models.CharField(max_length=150)
    hospital_name = models.CharField(max_length=200)
    city = models.CharField(max_length=100, default='Pune')
    address = models.TextField(blank=True, null=True)
    phone = models.CharField(max_length=50, blank=True, null=True)
    email = models.CharField(max_length=150, blank=True, null=True)
    qualification = models.CharField(max_length=200, blank=True, null=True)
    experience_yrs = models.IntegerField(default=10)
    avatar_url = models.URLField(max_length=500, blank=True, null=True)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def to_dict(self, preferred_id=None):
        return {
            'id': str(self.id),
            'name': self.name,
            'specialty': self.specialty,
            'hospital_name': self.hospital_name,
            'city': self.city,
            'address': self.address or f"{self.hospital_name}, {self.city}",
            'phone': self.phone,
            'email': self.email,
            'qualification': self.qualification,
            'experience_yrs': self.experience_yrs,
            'avatar_url': self.avatar_url,
            'is_available': self.is_available,
            'has_account': self.user_id is not None,
            'isPreferred': (preferred_id is not None and str(self.id) == str(preferred_id)),
            'created_at': self.created_at.isoformat(),
        }

    def __str__(self):
        return f"{self.name} ({self.specialty}) - {self.city}"


class UserPreferredDoctor(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='preferred_doctor_link')
    doctor = models.ForeignKey(DoctorEntity, on_delete=models.CASCADE, related_name='preferred_by_users')
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} -> {self.doctor.name}"


class DoctorChatMessage(models.Model):
    SENDER_CHOICES = (
        ('USER', 'User / Patient'),
        ('DOCTOR', 'Doctor / Specialist'),
    )
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='doctor_chat_messages')
    doctor = models.ForeignKey(DoctorEntity, on_delete=models.CASCADE, related_name='received_messages')
    sender = models.CharField(max_length=10, choices=SENDER_CHOICES, default='USER')
    message = models.TextField()
    read_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def to_dict(self):
        return {
            'id': str(self.id),
            'user_id': str(self.user_id),
            'doctor_id': str(self.doctor_id),
            'sender': self.sender,
            'message': self.message,
            'read_at': self.read_at.isoformat() if self.read_at else None,
            'created_at': self.created_at.isoformat(),
        }


class PatientMeeting(models.Model):
    patient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='api_meetings')
    doctor = models.ForeignKey(DoctorEntity, on_delete=models.CASCADE, related_name='api_meetings')
    scheduled_at = models.DateTimeField()
    mode = models.CharField(max_length=20, default='VIDEO')
    status = models.CharField(max_length=20, default='SCHEDULED')
    notes = models.TextField(blank=True, null=True)
    join_link = models.CharField(max_length=255, default='https://meet.google.com/hmo-care-pune')
    created_at = models.DateTimeField(auto_now_add=True)

    def to_dict(self):
        return {
            'id': str(self.id),
            'patientId': str(self.patient_id),
            'doctorId': str(self.doctor_id),
            'scheduledAt': self.scheduled_at.isoformat(),
            'mode': self.mode,
            'status': self.status,
            'notes': self.notes or '',
            'joinLink': self.join_link,
            'doctor': self.doctor.to_dict(),
            'createdAt': self.created_at.isoformat(),
        }


class Notification(models.Model):
    patient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='api_notifications')
    type = models.CharField(max_length=50, default='health_tip')
    title = models.CharField(max_length=255)
    message = models.TextField()
    read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def to_dict(self):
        return {
            'id': str(self.id),
            'patientId': str(self.patient_id),
            'user_id': str(self.patient_id),
            'type': self.type,
            'title': self.title,
            'message': self.message,
            'read': self.read,
            'read_at': self.created_at.isoformat() if self.read else None,
            'created_at': self.created_at.isoformat(),
            'scheduled_at': self.created_at.isoformat(),
            'scheduledAt': self.created_at.isoformat(),
        }


class PatientReport(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='api_reports')
    file = models.FileField(upload_to='reports/', null=True, blank=True)
    file_name = models.CharField(max_length=255)
    file_type = models.CharField(max_length=50, default='application/pdf')
    file_size = models.IntegerField(default=0)
    extracted_text = models.TextField(blank=True, null=True)
    summary = models.TextField(blank=True, null=True)
    abnormal_values = models.JSONField(default=list)
    risk_flags = models.JSONField(default=list)
    suggested_step = models.TextField(blank=True, null=True)
    is_flagged = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def to_dict(self):
        return {
            'id': str(self.id),
            'user_id': str(self.user_id),
            'file_name': self.file_name,
            'file_url': self.file.url if self.file else None,
            'file_type': self.file_type,
            'file_size': self.file_size,
            'extracted_text': self.extracted_text,
            'summary': self.summary,
            'abnormal_values': self.abnormal_values,
            'risk_flags': self.risk_flags,
            'suggested_step': self.suggested_step,
            'is_flagged': self.is_flagged,
            'abnormalValues': self.abnormal_values,
            'riskFlags': self.risk_flags,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat(),
        }


class MedicineOrderRecord(models.Model):
    patient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='api_medicine_orders')
    items = models.JSONField(default=list)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=50, default='Placed')
    delivery_address = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def to_dict(self):
        return {
            'id': str(self.id),
            'patientId': str(self.patient_id),
            'items': self.items,
            'totalAmount': float(self.total_amount),
            'status': self.status,
            'deliveryAddress': self.delivery_address,
            'createdAt': self.created_at.isoformat(),
            'updatedAt': self.updated_at.isoformat(),
        }
