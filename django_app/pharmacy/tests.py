from django.test import TestCase, override_settings
from django.urls import reverse
from django.contrib.auth import get_user_model
from .models import MedicineCategory, Medicine, MedicineOrder

User = get_user_model()


@override_settings(PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'])
class PharmacyTests(TestCase):
    def setUp(self):
        self.patient = User.objects.create_user(username='ph_pat', password='password123', role='PATIENT')
        self.admin = User.objects.create_user(username='ph_adm', password='password123', role='ADMIN', is_staff=True)
        cat = MedicineCategory.objects.create(name='Iron Therapy')
        self.med = Medicine.objects.create(
            category=cat,
            name='Autrin Capsule',
            description='Iron + Folic Acid',
            price=200.00,
            stock_quantity=5,
        )

    def test_cart_checkout_stock_decrement_and_cancel_restore(self):
        self.client.force_login(self.patient)
        self.client.get(reverse('add_to_cart', args=[self.med.id]))
        self.client.post(reverse('update_cart', args=[self.med.id]), {'action': 'inc'})

        res = self.client.post(reverse('checkout_view'), {
            'delivery_address': 'Kothrud, Pune',
            'contact_phone': '9822012345',
        })
        self.assertEqual(res.status_code, 302)
        self.med.refresh_from_db()
        self.assertEqual(self.med.stock_quantity, 3)

        order = MedicineOrder.objects.get(patient=self.patient)
        self.assertEqual(order.total_amount, 400)

        # Patient cancels PLACED order -> stock restored
        self.client.post(reverse('cancel_order', args=[order.id]))
        self.med.refresh_from_db()
        order.refresh_from_db()
        self.assertEqual(order.delivery_status, 'CANCELLED')
        self.assertEqual(self.med.stock_quantity, 5)

    def test_invalid_category_query_param_safe(self):
        res = self.client.get(reverse('medicine_list') + '?category=invalid')
        self.assertEqual(res.status_code, 200)
