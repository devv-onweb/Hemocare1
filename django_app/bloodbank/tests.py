from django.test import TestCase, override_settings
from django.urls import reverse
from django.contrib.auth import get_user_model
from datetime import date, timedelta
from .models import (
    BloodInventory, BloodUnit, BloodRequest, Donation, BloodCamp,
    COMPATIBILITY_MATRIX, sync_inventory_counts
)
from telemetry.models import LabReport

User = get_user_model()


@override_settings(PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'])
class BloodBankTestCase(TestCase):
    def setUp(self):
        self.patient = User.objects.create_user(
            username='test_patient', password='password123', role='PATIENT', blood_group='A_POS'
        )
        self.donor = User.objects.create_user(
            username='test_donor', password='password123', role='DONOR', blood_group='O_NEG'
        )
        self.admin = User.objects.create_user(
            username='test_admin', password='password123', role='ADMIN', is_staff=True, is_superuser=True
        )

    def test_universal_donor_compatibility(self):
        """Test that O- (Universal Donor) is compatible with A+ recipient"""
        compatible_groups = COMPATIBILITY_MATRIX.get('A_POS')
        self.assertIn('O_NEG', compatible_groups)
        self.assertIn('A_POS', compatible_groups)

    def test_fefo_expiry_calculation(self):
        """Test that shelf life is calculated as 42 days"""
        unit = BloodUnit.objects.create(
            blood_group='A_POS',
            collected_date=date.today(),
            status='AVAILABLE'
        )
        expected_expiry = date.today() + timedelta(days=42)
        self.assertEqual(unit.expiry_date, expected_expiry)
        self.assertFalse(unit.is_expired())

    def test_telemetry_cbc_anemia_flagging(self):
        """Test that Hemoglobin below 10.0 is flagged as risk"""
        report = LabReport.objects.create(
            patient=self.patient,
            report_title="Test CBC",
            test_date=date.today(),
            hemoglobin=8.5,
            platelets=220,
            wbc_count=6000
        )
        self.assertEqual(report.risk_level, 'MODERATE')
        self.assertIn("Low Hemoglobin", report.abnormal_findings)

    def test_blood_request_creation(self):
        """Test blood requisition workflow"""
        req = BloodRequest.objects.create(
            requester=self.patient,
            patient_name="Priya K",
            blood_group='A_POS',
            units_requested=2,
            hospital_name="Sahyadri Hospital, Pune",
            urgency='URGENT',
            clinical_reason="Orthopedic surgery"
        )
        self.assertEqual(req.status, 'PENDING')
        self.assertEqual(req.get_compatible_donor_groups(), ['A_POS', 'A_NEG', 'O_POS', 'O_NEG'])

    def test_fefo_dispatch_orders_earliest_expiry_first(self):
        """Admin fulfillment dispatches earliest-expiring compatible BloodUnits first"""
        unit_later = BloodUnit.objects.create(
            blood_group='A_POS',
            collected_date=date.today() - timedelta(days=5),
            expiry_date=date.today() + timedelta(days=37),
            status='AVAILABLE'
        )
        unit_sooner = BloodUnit.objects.create(
            blood_group='O_NEG',
            collected_date=date.today() - timedelta(days=30),
            expiry_date=date.today() + timedelta(days=12),
            status='AVAILABLE'
        )
        sync_inventory_counts()

        req = BloodRequest.objects.create(
            requester=self.patient,
            patient_name="Urgent Case",
            blood_group='A_POS',
            units_requested=1,
            hospital_name="Ruby Hall",
            urgency='CRITICAL',
            clinical_reason="Trauma"
        )

        self.client.force_login(self.admin)
        res = self.client.post(reverse('admin_fulfill_request', args=[req.id]))
        self.assertEqual(res.status_code, 302)

        req.refresh_from_db()
        unit_sooner.refresh_from_db()
        unit_later.refresh_from_db()
        self.assertEqual(req.status, 'FULFILLED')
        self.assertEqual(unit_sooner.status, 'DISPATCHED')
        self.assertEqual(unit_later.status, 'AVAILABLE')
        self.assertEqual(BloodInventory.objects.get(blood_group='O_NEG').units_available, 0)

    def test_donation_approval_and_certificate_pdf(self):
        """Approving a pending donation creates FEFO BloodUnit, increments inventory, and unlocks PDF certificate"""
        donation = Donation.objects.create(
            donor=self.donor,
            blood_group='O_NEG',
            units_donated=1,
            donation_date=date.today(),
            hemoglobin_level=14.2,
            status='PENDING',
            certificate_number='HEMO-TEST-001'
        )
        self.client.force_login(self.admin)
        res = self.client.post(reverse('admin_approve_donation', args=[donation.id]))
        self.assertEqual(res.status_code, 302)

        donation.refresh_from_db()
        self.assertEqual(donation.status, 'COMPLETED')
        self.assertEqual(BloodInventory.objects.get(blood_group='O_NEG').units_available, 1)

        # Donor can download PDF certificate
        self.client.force_login(self.donor)
        pdf_res = self.client.get(reverse('donor_certificate_pdf'))
        self.assertEqual(pdf_res.status_code, 200)
        self.assertEqual(pdf_res['Content-Type'], 'application/pdf')
        self.assertTrue(pdf_res.content.startswith(b'%PDF'))

    def test_camp_registration_toggle(self):
        camp = BloodCamp.objects.create(
            name='Test Pune Camp',
            organizer='SPPU',
            city='Pune',
            address='FC Road',
            date=date.today() + timedelta(days=5),
            contact='9999999999'
        )
        self.client.force_login(self.donor)
        self.client.get(reverse('register_camp', args=[camp.id]))
        self.assertIn(self.donor, camp.registered_donors.all())
        self.client.get(reverse('register_camp', args=[camp.id]))
        self.assertNotIn(self.donor, camp.registered_donors.all())
