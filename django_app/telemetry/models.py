from django.db import models
from django.conf import settings
from datetime import date
import re


def extract_cbc_from_uploaded_file(file_field):
    """Extract CBC numeric parameters from an uploaded PDF or TXT lab report."""
    if not file_field:
        return {}
    name = (getattr(file_field, 'name', '') or '').lower()
    ext = name.rsplit('.', 1)[-1] if '.' in name else ''
    text = ''
    try:
        file_field.seek(0)
        if ext == 'pdf':
            from pypdf import PdfReader
            reader = PdfReader(file_field)
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + '\n'
        elif ext in ('txt', 'csv'):
            raw = file_field.read()
            text = raw.decode('utf-8', errors='ignore') if isinstance(raw, bytes) else str(raw)
        file_field.seek(0)
    except Exception:
        return {}

    blob = text.lower()
    parsed = {}

    hb_m = re.search(r'(?:hemoglobin|haemoglobin|hb|hgb)[\s:=]+([0-9]+(?:\.[0-9]+)?)', blob)
    if hb_m:
        parsed['hemoglobin'] = float(hb_m.group(1))

    plt_m = re.search(r'(?:platelets?|platelet\s+count|plt|thrombocytes?(?:\s+count)?)[\s:=]+([0-9]+(?:,[0-9]+)*(?:\.[0-9]+)?)', blob)
    if plt_m:
        plt_val = float(plt_m.group(1).replace(',', ''))
        if plt_val >= 1000:
            plt_val = round(plt_val / 1000.0, 1)
        parsed['platelets'] = plt_val

    wbc_m = re.search(r'(?:wbc(?:\s+count)?|white\s+blood\s+cells?|leukocytes?|tlc|total\s+leukocyte\s+count)[\s:=]+([0-9]+(?:,[0-9]+)*(?:\.[0-9]+)?)', blob)
    if wbc_m:
        wbc_val = float(wbc_m.group(1).replace(',', ''))
        if wbc_val < 100:
            wbc_val = wbc_val * 1000.0
        parsed['wbc_count'] = wbc_val

    rbc_m = re.search(r'(?:rbc(?:\s+count)?|red\s+blood\s+cells?|erythrocytes?)[\s:=]+([0-9]+(?:\.[0-9]+)?)', blob)
    if rbc_m:
        parsed['rbc_count'] = float(rbc_m.group(1))

    hct_m = re.search(r'(?:hematocrit|haematocrit|pcv|hct)[\s:=]+([0-9]+(?:\.[0-9]+)?)', blob)
    if hct_m:
        parsed['hematocrit'] = float(hct_m.group(1))

    return parsed

class LabReport(models.Model):
    RISK_LEVEL_CHOICES = (
        ('NORMAL', 'Normal / Healthy Range'),
        ('MODERATE', 'Moderate Attention Needed'),
        ('HIGH', 'Critical / Doctor Review Required'),
    )

    patient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='lab_reports')
    report_title = models.CharField(max_length=200, default='Complete Blood Count (CBC) Panel')
    test_date = models.DateField(default=date.today)
    lab_name = models.CharField(max_length=200, default='Pune Central Diagnostic Pathology')
    file_attachment = models.FileField(upload_to='lab_reports/', blank=True, null=True)

    # Key CBC Telemetry Parameters
    hemoglobin = models.FloatField(blank=True, null=True, help_text="g/dL (Normal: 12.0 - 17.5)")
    rbc_count = models.FloatField(blank=True, null=True, help_text="million/mcL (Normal: 4.0 - 5.9)")
    wbc_count = models.FloatField(blank=True, null=True, help_text="/mcL (Normal: 4,000 - 11,000)")
    platelets = models.FloatField(blank=True, null=True, help_text="thousand/mcL (Normal: 150 - 450)")
    hematocrit = models.FloatField(blank=True, null=True, help_text="% (Normal: 36 - 50)")

    # Automated Clinical Synopsis
    risk_level = models.CharField(max_length=20, choices=RISK_LEVEL_CHOICES, default='NORMAL')
    ai_synopsis = models.TextField(blank=True, null=True, help_text="Automated clinical telemetry summary")
    abnormal_findings = models.TextField(blank=True, null=True, help_text="Flagged out-of-range parameters")
    action_recommendation = models.TextField(blank=True, null=True, help_text="Next clinical steps or specialist consultation")

    created_at = models.DateTimeField(auto_now_add=True)

    def analyze_parameters(self):
        findings = []
        high_risk = False
        moderate_risk = False

        if self.hemoglobin is not None:
            if self.hemoglobin < 10.0:
                findings.append(f"Low Hemoglobin ({self.hemoglobin} g/dL): Indicative of moderate-to-severe Anemia.")
                if self.hemoglobin < 8.0:
                    high_risk = True
                else:
                    moderate_risk = True
            elif self.hemoglobin > 18.0:
                findings.append(f"Elevated Hemoglobin ({self.hemoglobin} g/dL): Polycythemia risk.")
                moderate_risk = True

        if self.platelets is not None:
            if self.platelets < 100:
                findings.append(f"Low Platelet Count ({self.platelets} k/mcL): Thrombocytopenia (bleeding risk).")
                if self.platelets < 50:
                    high_risk = True
                else:
                    moderate_risk = True
            elif self.platelets > 500:
                findings.append(f"High Platelet Count ({self.platelets} k/mcL): Thrombocytosis.")
                moderate_risk = True

        if self.wbc_count is not None:
            if self.wbc_count < 3500:
                findings.append(f"Leukopenia ({self.wbc_count}/mcL): Immunocompromised risk.")
                moderate_risk = True
            elif self.wbc_count > 12000:
                findings.append(f"Leukocytosis ({self.wbc_count}/mcL): Active bacterial infection or inflammation.")
                if self.wbc_count > 20000:
                    high_risk = True
                else:
                    moderate_risk = True

        if self.rbc_count is not None:
            if self.rbc_count < 4.0:
                findings.append(f"Low RBC Count ({self.rbc_count} M/mcL): Reduced oxygen-carrying capacity.")
                moderate_risk = True
            elif self.rbc_count > 6.1:
                findings.append(f"Elevated RBC Count ({self.rbc_count} M/mcL): Erythrocytosis / dehydration risk.")
                moderate_risk = True

        if self.hematocrit is not None:
            if self.hematocrit < 36.0:
                findings.append(f"Low Hematocrit ({self.hematocrit}%): Consistent with low red cell volume / anemia.")
                moderate_risk = True
            elif self.hematocrit > 52.0:
                findings.append(f"Elevated Hematocrit ({self.hematocrit}%): Hemoconcentration risk.")
                moderate_risk = True

        if high_risk:
            self.risk_level = 'HIGH'
            self.action_recommendation = "Urgent Hematologist consultation recommended. Follow up immediately."
        elif moderate_risk:
            self.risk_level = 'MODERATE'
            self.action_recommendation = "Schedule a routine teleconsultation with a specialist. Repeat CBC in 2 weeks."
        else:
            self.risk_level = 'NORMAL'
            self.action_recommendation = "All hematological markers are within healthy reference baselines."

        self.abnormal_findings = "\n".join(findings) if findings else "All measured parameters are within standard physiological ranges."
        self.ai_synopsis = f"Automated AI Telemetry Analysis completed for {self.patient.get_full_name() or self.patient.username} on {self.test_date}. Clinical risk assessed as {self.get_risk_level_display()}."

    def save(self, *args, **kwargs):
        if self.file_attachment and any(
            v is None for v in (self.hemoglobin, self.platelets, self.wbc_count, self.rbc_count, self.hematocrit)
        ):
            extracted = extract_cbc_from_uploaded_file(self.file_attachment)
            for field in ('hemoglobin', 'platelets', 'wbc_count', 'rbc_count', 'hematocrit'):
                if getattr(self, field) is None and field in extracted:
                    setattr(self, field, extracted[field])
        self.analyze_parameters()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.report_title} - {self.patient.username} ({self.test_date}) [{self.risk_level}]"


class VitalsLog(models.Model):
    patient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='vitals_logs')
    recorded_at = models.DateTimeField(auto_now_add=True)
    systolic_bp = models.IntegerField(blank=True, null=True, help_text="mmHg (e.g. 120)")
    diastolic_bp = models.IntegerField(blank=True, null=True, help_text="mmHg (e.g. 80)")
    heart_rate = models.IntegerField(blank=True, null=True, help_text="BPM (e.g. 72)")
    blood_glucose = models.FloatField(blank=True, null=True, help_text="mg/dL Fasting/PP")
    spo2 = models.FloatField(blank=True, null=True, help_text="Blood Oxygen % (e.g. 98)")
    temperature = models.FloatField(blank=True, null=True, help_text="°F (e.g. 98.6)")
    notes = models.CharField(max_length=255, blank=True, null=True)

    def is_bp_normal(self):
        if self.systolic_bp and self.diastolic_bp:
            return self.systolic_bp <= 120 and self.diastolic_bp <= 80
        return True

    def __str__(self):
        return f"Vitals for {self.patient.username} at {self.recorded_at.strftime('%d-%m-%Y %H:%M')}"
