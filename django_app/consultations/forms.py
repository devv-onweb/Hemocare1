from django import forms
from .models import Appointment
from datetime import date

class AppointmentBookingForm(forms.ModelForm):
    class Meta:
        model = Appointment
        fields = ('appointment_date', 'appointment_time', 'consultation_type', 'patient_notes')
        widgets = {
            'appointment_date': forms.DateInput(attrs={'class': 'form-control', 'type': 'date'}),
            'appointment_time': forms.Select(choices=[
                ('09:30 AM - 10:00 AM', '09:30 AM - 10:00 AM'),
                ('10:30 AM - 11:00 AM', '10:30 AM - 11:00 AM'),
                ('11:30 AM - 12:00 PM', '11:30 AM - 12:00 PM'),
                ('02:00 PM - 02:30 PM', '02:00 PM - 02:30 PM'),
                ('03:30 PM - 04:00 PM', '03:30 PM - 04:00 PM'),
                ('05:00 PM - 05:30 PM', '05:00 PM - 05:30 PM'),
            ], attrs={'class': 'form-select'}),
            'consultation_type': forms.Select(attrs={'class': 'form-select'}),
            'patient_notes': forms.Textarea(attrs={'class': 'form-control', 'rows': 3, 'placeholder': 'Describe your symptoms, lab test questions, or current medications...'}),
        }


class DoctorPrescriptionForm(forms.ModelForm):
    class Meta:
        model = Appointment
        fields = ('doctor_prescription', 'status', 'meeting_link')
        widgets = {
            'doctor_prescription': forms.Textarea(attrs={'class': 'form-control', 'rows': 4, 'placeholder': 'Enter diagnosis, prescribed medicines, dietary advice...'}),
            'status': forms.Select(attrs={'class': 'form-select'}),
            'meeting_link': forms.URLInput(attrs={'class': 'form-control'}),
        }
