import json
from django.test import TestCase, Client
from django.contrib.auth import get_user_model
from bloodbank.models import BloodInventory

User = get_user_model()


class HemocareApiTests(TestCase):
    def setUp(self):
        self.client = Client()
        self.patient = User.objects.create_user(
            username='api_patient',
            email='patient@test.org',
            password='Password123!',
            role='PATIENT',
            blood_group='O_POS',
        )
        self.hospital = User.objects.create_user(
            username='api_hospital',
            email='hosp@test.org',
            password='Password123!',
            role='HOSPITAL',
        )
        self.admin = User.objects.create_user(
            username='api_admin',
            email='admin@test.org',
            password='Password123!',
            role='ADMIN',
            is_staff=True,
            is_superuser=True,
        )
        BloodInventory.objects.get_or_create(
            blood_group='O_POS', defaults={'units_available': 10, 'critical_threshold': 3}
        )

    def _login(self, email):
        res = self.client.post(
            '/api/auth/login',
            data=json.dumps({'email': email, 'password': 'Password123!'}),
            content_type='application/json',
        )
        self.assertEqual(res.status_code, 200)
        return res.json()['token']

    def test_health_and_inventory(self):
        self.assertEqual(self.client.get('/health').status_code, 200)
        self.assertEqual(self.client.get('/api/inventory').status_code, 200)

    def test_admin_dashboard_rbac(self):
        hosp_token = self._login('hosp@test.org')
        self.assertEqual(
            self.client.get('/api/admin/dashboard', HTTP_AUTHORIZATION=f'Bearer {hosp_token}').status_code,
            403,
        )

        admin_token = self._login('admin@test.org')
        res = self.client.get('/api/admin/dashboard', HTTP_AUTHORIZATION=f'Bearer {admin_token}')
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json().get('success'))
        self.assertIn('backend_info', res.json())

    def test_chatbot_emergency_and_ml(self):
        token = self._login('patient@test.org')
        res = self.client.post(
            '/api/chatbot/message',
            data=json.dumps({'message': 'I have chest pain'}),
            content_type='application/json',
            HTTP_AUTHORIZATION=f'Bearer {token}',
        )
        self.assertEqual(res.status_code, 200)
        self.assertFalse(res.json().get('ml_used'))
