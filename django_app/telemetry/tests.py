from django.test import TestCase, override_settings
from django.urls import reverse
from django.core.files.uploadedfile import SimpleUploadedFile
from django.contrib.auth import get_user_model
from datetime import date
from .models import LabReport, VitalsLog

User = get_user_model()


@override_settings(PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'])
class TelemetryTests(TestCase):
    def setUp(self):
        self.patient = User.objects.create_user(
            username='tel_patient', password='password123', role='PATIENT'
        )

    def test_txt_lab_report_auto_extraction_and_high_risk_flagging(self):
        sample_txt = SimpleUploadedFile(
            'cbc_report.txt',
            b'Hemoglobin: 7.2 g/dL\nPlatelet Count: 42,000 /mcL\nWBC: 14500 /mcL\nRBC: 3.4\nHematocrit: 28.0',
            content_type='text/plain'
        )
        self.client.force_login(self.patient)
        res = self.client.post(reverse('upload_report'), {
            'report_title': 'Emergency CBC Panel',
            'test_date': date.today().isoformat(),
            'lab_name': 'Pune Lab',
            'file_attachment': sample_txt,
        })
        self.assertEqual(res.status_code, 302)
        report = LabReport.objects.get(patient=self.patient)
        self.assertEqual(report.hemoglobin, 7.2)
        self.assertEqual(report.platelets, 42.0)
        self.assertEqual(report.risk_level, 'HIGH')
        self.assertIn('Low Hemoglobin', report.abnormal_findings)
        self.assertIn('Low Platelet Count', report.abnormal_findings)

    def test_vitals_logging_and_report_deletion(self):
        self.client.force_login(self.patient)
        self.client.post(reverse('vitals_view'), {
            'systolic_bp': 118,
            'diastolic_bp': 76,
            'heart_rate': 72,
            'spo2': 98,
            'blood_glucose': 92,
        })
        self.assertEqual(VitalsLog.objects.filter(patient=self.patient).count(), 1)

        report = LabReport.objects.create(patient=self.patient, report_title='Temp', hemoglobin=13.5)
        del_res = self.client.post(reverse('delete_report', args=[report.id]))
        self.assertRedirects(del_res, reverse('telemetry_reports'))
        self.assertFalse(LabReport.objects.filter(pk=report.pk).exists())
