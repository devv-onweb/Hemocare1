from django.test import TestCase, override_settings
from django.urls import reverse
from django.contrib.auth import get_user_model
from consultations.models import Doctor

User = get_user_model()


@override_settings(PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'])
class AccountsAndRoleGuardsTests(TestCase):
    def setUp(self):
        self.patient = User.objects.create_user(
            username='p1', email='p1@example.com', password='password123', role='PATIENT'
        )
        self.donor = User.objects.create_user(
            username='d1', email='d1@example.com', password='password123', role='DONOR'
        )
        self.doctor = User.objects.create_user(
            username='doc1', email='doc1@example.com', password='password123', role='DOCTOR'
        )
        self.admin = User.objects.create_user(
            username='adm1', email='adm1@example.com', password='password123', role='ADMIN', is_staff=True
        )

    def test_dashboard_dispatcher_routes_by_role(self):
        self.client.force_login(self.patient)
        self.assertRedirects(self.client.get(reverse('dashboard')), reverse('patient_dashboard'))

        self.client.force_login(self.donor)
        self.assertRedirects(self.client.get(reverse('dashboard')), reverse('donor_dashboard'))

        self.client.force_login(self.doctor)
        self.assertRedirects(self.client.get(reverse('dashboard')), reverse('doctor_dashboard'))

        self.client.force_login(self.admin)
        self.assertRedirects(self.client.get(reverse('dashboard')), reverse('admin_command_center'))

    def test_patient_cannot_access_doctor_dashboard_or_create_doctor_profile(self):
        self.client.force_login(self.patient)
        res = self.client.get(reverse('doctor_dashboard'))
        self.assertEqual(res.status_code, 302)
        self.assertFalse(Doctor.objects.filter(user=self.patient).exists())

    def test_profile_bmi_calculation_on_update(self):
        self.client.force_login(self.patient)
        res = self.client.post(reverse('profile'), {
            'first_name': 'Priya',
            'last_name': 'Kulkarni',
            'email': 'p1@example.com',
            'phone': '9822012345',
            'city': 'Pune',
            'blood_group': 'A_POS',
            'weight_kg': 60,
            'height_cm': 160,
        })
        self.assertRedirects(res, reverse('profile'))
        self.patient.refresh_from_db()
        self.assertAlmostEqual(self.patient.profile.bmi, 23.44, places=2)
