from django import forms
from .models import BloodRequest, Donation, BloodCamp, BLOOD_GROUP_CHOICES
from datetime import date

class BloodRequestForm(forms.ModelForm):
    class Meta:
        model = BloodRequest
        fields = ('patient_name', 'blood_group', 'units_requested', 'hospital_name', 'hospital_city', 'hospital_address', 'doctor_in_charge', 'urgency', 'clinical_reason')
        widgets = {
            'patient_name': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Patient Full Name'}),
            'blood_group': forms.Select(attrs={'class': 'form-select'}),
            'units_requested': forms.NumberInput(attrs={'class': 'form-control', 'min': '1', 'max': '10'}),
            'hospital_name': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Hospital / Clinic Name'}),
            'hospital_city': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'City (e.g. Pune)'}),
            'hospital_address': forms.Textarea(attrs={'class': 'form-control', 'rows': 2, 'placeholder': 'Hospital Ward / Room / Location'}),
            'doctor_in_charge': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Attending Physician Name'}),
            'urgency': forms.Select(attrs={'class': 'form-select'}),
            'clinical_reason': forms.Textarea(attrs={'class': 'form-control', 'rows': 3, 'placeholder': 'Clinical Diagnosis, Trauma, Emergency Surgery, Thalassemia...'}),
        }

    def clean_units_requested(self):
        units = self.cleaned_data.get('units_requested')
        if units is None or units < 1 or units > 10:
            raise forms.ValidationError("Units requested must be between 1 and 10 per requisition.")
        return units


class DonationBookingForm(forms.ModelForm):
    class Meta:
        model = Donation
        fields = ('blood_group', 'donation_date', 'camp', 'hemoglobin_level', 'pulse_rate', 'blood_pressure')
        widgets = {
            'blood_group': forms.Select(attrs={'class': 'form-select'}),
            'donation_date': forms.DateInput(attrs={'class': 'form-control', 'type': 'date'}),
            'camp': forms.Select(attrs={'class': 'form-select'}),
            'hemoglobin_level': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.1', 'placeholder': 'Hemoglobin (g/dL, min 12.5)'}),
            'pulse_rate': forms.NumberInput(attrs={'class': 'form-control', 'placeholder': 'Pulse Rate (BPM)'}),
            'blood_pressure': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'BP (e.g. 120/80)'}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['camp'].queryset = BloodCamp.objects.filter(date__gte=date.today())
        self.fields['camp'].required = False

    def clean_donation_date(self):
        d_date = self.cleaned_data.get('donation_date')
        if d_date and d_date < date.today():
            raise forms.ValidationError("Donation date cannot be in the past.")
        return d_date

    def clean_hemoglobin_level(self):
        hb = self.cleaned_data.get('hemoglobin_level')
        if hb is not None and hb < 12.5:
            raise forms.ValidationError("Clinical Safety Rule: Minimum hemoglobin of 12.5 g/dL is required to donate blood.")
        return hb

    def clean_pulse_rate(self):
        pulse = self.cleaned_data.get('pulse_rate')
        if pulse is not None and (pulse < 50 or pulse > 100):
            raise forms.ValidationError("Clinical Safety Rule: Resting pulse rate must be between 50 and 100 BPM.")
        return pulse


class BloodCampForm(forms.ModelForm):
    class Meta:
        model = BloodCamp
        fields = ('name', 'organizer', 'city', 'address', 'date', 'start_time', 'end_time', 'contact', 'target_units')
        widgets = {
            'name': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Camp Name'}),
            'organizer': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Organizer / Hospital'}),
            'city': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Pune'}),
            'address': forms.Textarea(attrs={'class': 'form-control', 'rows': 2, 'placeholder': 'Full Venue Address'}),
            'date': forms.DateInput(attrs={'class': 'form-control', 'type': 'date'}),
            'start_time': forms.TextInput(attrs={'class': 'form-control'}),
            'end_time': forms.TextInput(attrs={'class': 'form-control'}),
            'contact': forms.TextInput(attrs={'class': 'form-control', 'placeholder': '+91 ...'}),
            'target_units': forms.NumberInput(attrs={'class': 'form-control', 'min': '10'}),
        }
