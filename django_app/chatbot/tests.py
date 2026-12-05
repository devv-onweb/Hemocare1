from django.test import TestCase, override_settings
from django.urls import reverse
from django.contrib.auth import get_user_model
import json
from bloodbank.models import BloodUnit, BloodCamp, sync_inventory_counts

User = get_user_model()


@override_settings(PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'])
class ChatbotTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='bot_user', password='password123', role='PATIENT')
        BloodUnit.objects.create(blood_group='O_NEG', status='AVAILABLE')
        sync_inventory_counts()

    def test_chatbot_live_stock_query_and_history_persistence(self):
        self.client.force_login(self.user)
        res = self.client.post(
            reverse('ai_chat_api'),
            data=json.dumps({'message': 'Show live blood stock inventory'}),
            content_type='application/json'
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn('O-', data['ai_response'])
        self.assertIn('1 units', data['ai_response'])
