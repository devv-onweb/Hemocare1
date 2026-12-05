from django.contrib import admin
from .models import Doctor, Appointment, ConsultationMessage

@admin.register(Doctor)
class DoctorAdmin(admin.ModelAdmin):
    list_display = ('user', 'specialty', 'hospital_name', 'experience_years', 'consultation_fee', 'is_available_today')
    list_filter = ('specialty', 'is_available_today', 'city')
    search_fields = ('user__first_name', 'user__last_name', 'user__username', 'hospital_name')

@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ('id', 'patient', 'doctor', 'appointment_date', 'appointment_time', 'consultation_type', 'status')
    list_filter = ('consultation_type', 'status', 'appointment_date')
    search_fields = ('patient__username', 'doctor__user__first_name', 'doctor__user__last_name')

@admin.register(ConsultationMessage)
class ConsultationMessageAdmin(admin.ModelAdmin):
    list_display = ('sender', 'receiver', 'sent_at', 'is_read')
    list_filter = ('is_read', 'sent_at')
