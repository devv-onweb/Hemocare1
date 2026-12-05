from django import forms
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth import get_user_model
from .models import UserProfile

User = get_user_model()

class UserRegistrationForm(UserCreationForm):
    first_name = forms.CharField(max_length=30, required=True, widget=forms.TextInput(attrs={'placeholder': 'First Name'}))
    last_name = forms.CharField(max_length=30, required=True, widget=forms.TextInput(attrs={'placeholder': 'Last Name'}))
    email = forms.EmailField(required=True, widget=forms.EmailInput(attrs={'placeholder': 'Email Address'}))
    phone = forms.CharField(max_length=15, required=False, widget=forms.TextInput(attrs={'placeholder': 'Mobile Number (e.g. +91 98220 12345)'}))
    role = forms.ChoiceField(choices=User.ROLE_CHOICES, required=True, help_text="Select your platform role")
    blood_group = forms.ChoiceField(choices=User.BLOOD_GROUP_CHOICES, required=False, help_text="Select blood group if known")
    city = forms.CharField(max_length=100, initial='Pune', widget=forms.TextInput(attrs={'placeholder': 'City'}))

    class Meta(UserCreationForm.Meta):
        model = User
        fields = ('username', 'first_name', 'last_name', 'email', 'phone', 'role', 'blood_group', 'city')

    def clean_email(self):
        email = self.cleaned_data.get('email', '').strip().lower()
        if email and User.objects.filter(email__iexact=email).exists():
            raise forms.ValidationError("An account with this email address already exists.")
        return email

    def clean_email(self):
        email = self.cleaned_data.get('email', '').strip().lower()
        if email and self.instance and self.instance.user_id:
            if User.objects.filter(email__iexact=email).exclude(pk=self.instance.user_id).exists():
                raise forms.ValidationError("This email address is already used by another account.")
        return email

    def clean_weight_kg(self):
        w = self.cleaned_data.get('weight_kg')
        if w is not None and (w <= 0 or w > 350):
            raise forms.ValidationError("Please enter a valid weight in kg (1 - 350).")
        return w

    def clean_height_cm(self):
        h = self.cleaned_data.get('height_cm')
        if h is not None and (h <= 0 or h > 275):
            raise forms.ValidationError("Please enter a valid height in cm (1 - 275).")
        return h

    def save(self, commit=True):
        user = super().save(commit=False)
        user.first_name = self.cleaned_data['first_name']
        user.last_name = self.cleaned_data['last_name']
        user.email = self.cleaned_data['email']
        user.phone = self.cleaned_data['phone']
        user.role = self.cleaned_data['role']
        user.blood_group = self.cleaned_data['blood_group']
        user.city = self.cleaned_data['city']
        if commit:
            user.save()
            UserProfile.objects.get_or_create(user=user)
            if user.role == 'DOCTOR':
                from consultations.models import Doctor
                Doctor.objects.get_or_create(user=user, defaults={'city': user.city or 'Pune'})
        return user


class UserProfileForm(forms.ModelForm):
    first_name = forms.CharField(max_length=30, required=True)
    last_name = forms.CharField(max_length=30, required=True)
    email = forms.EmailField(required=True)
    phone = forms.CharField(max_length=15, required=False)
    city = forms.CharField(max_length=100, required=False)
    blood_group = forms.ChoiceField(choices=User.BLOOD_GROUP_CHOICES, required=False)

    class Meta:
        model = UserProfile
        fields = ('gender', 'dob', 'weight_kg', 'height_cm', 'address', 'emergency_contact', 'existing_conditions', 'allergies')
        widgets = {
            'dob': forms.DateInput(attrs={'type': 'date'}),
            'address': forms.Textarea(attrs={'rows': 2}),
            'existing_conditions': forms.Textarea(attrs={'rows': 2}),
            'allergies': forms.Textarea(attrs={'rows': 2}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.instance and self.instance.user:
            self.fields['first_name'].initial = self.instance.user.first_name
            self.fields['last_name'].initial = self.instance.user.last_name
            self.fields['email'].initial = self.instance.user.email
            self.fields['phone'].initial = self.instance.user.phone
            self.fields['city'].initial = self.instance.user.city
            self.fields['blood_group'].initial = self.instance.user.blood_group

    def clean_email(self):
        email = self.cleaned_data.get('email', '').strip().lower()
        if email and self.instance and self.instance.user_id:
            if User.objects.filter(email__iexact=email).exclude(pk=self.instance.user_id).exists():
                raise forms.ValidationError("This email address is already used by another account.")
        return email

    def clean_weight_kg(self):
        w = self.cleaned_data.get('weight_kg')
        if w is not None and (w <= 0 or w > 350):
            raise forms.ValidationError("Please enter a valid weight in kg (1 - 350).")
        return w

    def clean_height_cm(self):
        h = self.cleaned_data.get('height_cm')
        if h is not None and (h <= 0 or h > 275):
            raise forms.ValidationError("Please enter a valid height in cm (1 - 275).")
        return h

    def save(self, commit=True):
        profile = super().save(commit=False)
        user = profile.user
        user.first_name = self.cleaned_data['first_name']
        user.last_name = self.cleaned_data['last_name']
        user.email = self.cleaned_data['email']
        user.phone = self.cleaned_data['phone']
        user.city = self.cleaned_data['city']
        user.blood_group = self.cleaned_data['blood_group']
        if commit:
            user.save()
            profile.save()
        return profile
