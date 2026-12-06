from django.db import models
from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    ROLE_CHOICES = (
        ('PATIENT', 'Patient'),
        ('DONOR', 'Blood Donor'),
        ('DOCTOR', 'Doctor / Specialist'),
        ('ADMIN', 'Hospital / Blood Bank Admin'),
    )
    BLOOD_GROUP_CHOICES = (
        ('A_POS', 'A+ (A Positive)'),
        ('A_NEG', 'A- (A Negative)'),
        ('B_POS', 'B+ (B Positive)'),
        ('B_NEG', 'B- (B Negative)'),
        ('AB_POS', 'AB+ (AB Positive)'),
        ('AB_NEG', 'AB- (AB Negative)'),
        ('O_POS', 'O+ (O Positive)'),
        ('O_NEG', 'O- (O Negative)'),
    )

    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='PATIENT')
    phone = models.CharField(max_length=15, blank=True, null=True)
    blood_group = models.CharField(max_length=10, choices=BLOOD_GROUP_CHOICES, blank=True, null=True)
    city = models.CharField(max_length=100, default='Pune')
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def is_patient(self):
        return self.role == 'PATIENT' or self.is_superuser

    def is_donor(self):
        return self.role == 'DONOR' or self.is_superuser

    def is_doctor(self):
        return self.role == 'DOCTOR' or self.is_superuser

    def is_admin_user(self):
        return self.role == 'ADMIN' or self.is_superuser or self.is_staff

    def get_blood_group_display_short(self):
        mapping = {
            'A_POS': 'A+', 'A_NEG': 'A-',
            'B_POS': 'B+', 'B_NEG': 'B-',
            'AB_POS': 'AB+', 'AB_NEG': 'AB-',
            'O_POS': 'O+', 'O_NEG': 'O-'
        }
        return mapping.get(self.blood_group, self.blood_group or 'Unknown')

    def __str__(self):
        return f"{self.get_full_name() or self.username} ({self.get_role_display()})"


class UserProfile(models.Model):
    GENDER_CHOICES = (
        ('MALE', 'Male'),
        ('FEMALE', 'Female'),
        ('OTHER', 'Other'),
    )

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    hospital_name = models.CharField(max_length=200, blank=True, default='')
    gst_number = models.CharField(max_length=50, blank=True, default='')
    hospital_specialization = models.CharField(max_length=200, blank=True, default='')
    dob = models.DateField(blank=True, null=True)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, blank=True, null=True)
    weight_kg = models.FloatField(blank=True, null=True, help_text="Weight in Kilograms")
    height_cm = models.FloatField(blank=True, null=True, help_text="Height in Centimeters")
    bmi = models.FloatField(blank=True, null=True, help_text="Calculated Body Mass Index")
    address = models.TextField(blank=True, null=True)
    emergency_contact = models.CharField(max_length=15, blank=True, null=True)
    existing_conditions = models.TextField(blank=True, null=True, help_text="Diabetes, Hypertension, etc.")
    allergies = models.TextField(blank=True, null=True, help_text="Known drug or food allergies")
    last_donation_date = models.DateField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def calculate_bmi(self):
        if self.weight_kg and self.height_cm and self.height_cm > 0:
            height_m = self.height_cm / 100.0
            self.bmi = round(self.weight_kg / (height_m * height_m), 2)
            return self.bmi
        return None

    def save(self, *args, **kwargs):
        self.calculate_bmi()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Profile of {self.user.username}"
