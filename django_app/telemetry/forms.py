from django import forms
from .models import LabReport, VitalsLog
from datetime import date

class LabReportUploadForm(forms.ModelForm):
    class Meta:
        model = LabReport
        fields = ('report_title', 'test_date', 'lab_name', 'hemoglobin', 'rbc_count', 'wbc_count', 'platelets', 'hematocrit', 'file_attachment')
        widgets = {
            'report_title': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'e.g. Complete Blood Count (CBC) Panel'}),
            'test_date': forms.DateInput(attrs={'class': 'form-control', 'type': 'date'}),
            'lab_name': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'e.g. Pune Central Diagnostics'}),
            'hemoglobin': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.1', 'placeholder': 'g/dL (Normal: 12.0 - 17.5)'}),
            'rbc_count': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.1', 'placeholder': 'million/mcL (Normal: 4.0 - 5.9)'}),
            'wbc_count': forms.NumberInput(attrs={'class': 'form-control', 'placeholder': '/mcL (Normal: 4,000 - 11,000)'}),
            'platelets': forms.NumberInput(attrs={'class': 'form-control', 'placeholder': 'thousand/mcL (Normal: 150 - 450)'}),
            'hematocrit': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.1', 'placeholder': '% (Normal: 36 - 50)'}),
            'file_attachment': forms.FileInput(attrs={'class': 'form-control'}),
        }


class VitalsLogForm(forms.ModelForm):
    class Meta:
        model = VitalsLog
        fields = ('systolic_bp', 'diastolic_bp', 'heart_rate', 'blood_glucose', 'spo2', 'temperature', 'notes')
        widgets = {
            'systolic_bp': forms.NumberInput(attrs={'class': 'form-control', 'placeholder': 'mmHg (e.g. 120)'}),
            'diastolic_bp': forms.NumberInput(attrs={'class': 'form-control', 'placeholder': 'mmHg (e.g. 80)'}),
            'heart_rate': forms.NumberInput(attrs={'class': 'form-control', 'placeholder': 'BPM (e.g. 72)'}),
            'blood_glucose': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.1', 'placeholder': 'mg/dL (e.g. 95)'}),
            'spo2': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.1', 'placeholder': '% (e.g. 98)'}),
            'temperature': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.1', 'placeholder': '°F (e.g. 98.6)'}),
            'notes': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'e.g. Fasting reading / Post-exercise'}),
        }
