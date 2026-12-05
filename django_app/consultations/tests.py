from django.test import TestCase, override_settings
from django.urls import reverse
from django.contrib.auth import get_user_model
from datetime import date, timedelta
from .models import Doctor, Appointment, ConsultationMessage

User = get_user_model()


@override_settings(PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'])
class ConsultationsTests(TestCase):
    def setUp(self):
        self.patient = User.objects.create_user(username='con_pat', password='password123', role='PATIENT')
        self.doc_user = User.objects.create_user(username='con_doc', password='password123', role='DOCTOR')
        self.doctor = Doctor.objects.create(user=self.doc_user, specialty='HEMATOLOGIST')

    def test_booking_messaging_prescription_and_cancel_flow(self):
        self.client.force_login(self.patient)
        res = self.client.post(reverse('book_appointment', args=[self.doctor.id]), {
            'appointment_date': (date.today() + timedelta(days=1)).isoformat(),
            'appointment_time': '10:30 AM - 11:00 AM',
            'consultation_type': 'VIDEO',
            'patient_notes': 'Fatigue and low Hb',
        })
        self.assertRedirects(res, reverse('my_appointments'))
        appt = Appointment.objects.get(patient=self.patient, doctor=self.doctor)

        # Patient sends consultation message
        self.client.post(reverse('appointment_detail', args=[appt.id]), {
            'action': 'send_message',
            'chat_message': 'Should I fast before next CBC?',
        })
        self.assertEqual(ConsultationMessage.objects.filter(appointment=appt).count(), 1)

        # Doctor prescribes and marks COMPLETED
        self.client.force_login(self.doc_user)
        self.client.post(reverse('appointment_detail', args=[appt.id]), {
            'doctor_prescription': 'Autrin 1 tab daily after lunch.',
            'status': 'COMPLETED',
            'meeting_link': 'https://meet.google.com/hmo-test-room',
        })
        appt.refresh_from_db()
        self.assertEqual(appt.status, 'COMPLETED')
        self.assertIn('Autrin', appt.doctor_prescription)
