from django.db import models
from django.conf import settings
from datetime import timedelta, date
import uuid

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

# Compatibility Matrix for Red Blood Cells
# Recipient -> list of compatible Donor groups
COMPATIBILITY_MATRIX = {
    'A_POS': ['A_POS', 'A_NEG', 'O_POS', 'O_NEG'],
    'A_NEG': ['A_NEG', 'O_NEG'],
    'B_POS': ['B_POS', 'B_NEG', 'O_POS', 'O_NEG'],
    'B_NEG': ['B_NEG', 'O_NEG'],
    'AB_POS': ['A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG'], # Universal Recipient
    'AB_NEG': ['AB_NEG', 'A_NEG', 'B_NEG', 'O_NEG'],
    'O_POS': ['O_POS', 'O_NEG'],
    'O_NEG': ['O_NEG'], # Universal Donor
}


class BloodInventory(models.Model):
    """Aggregate stock counter per blood group"""
    blood_group = models.CharField(max_length=10, choices=BLOOD_GROUP_CHOICES, unique=True)
    units_available = models.PositiveIntegerField(default=0)
    critical_threshold = models.PositiveIntegerField(default=5)
    updated_at = models.DateTimeField(auto_now=True)

    def get_status(self):
        if self.units_available == 0:
            return 'OUT_OF_STOCK'
        elif self.units_available <= self.critical_threshold:
            return 'CRITICAL'
        elif self.units_available <= (self.critical_threshold * 2):
            return 'LOW'
        return 'SUFFICIENT'

    def get_short_name(self):
        mapping = {
            'A_POS': 'A+', 'A_NEG': 'A-',
            'B_POS': 'B+', 'B_NEG': 'B-',
            'AB_POS': 'AB+', 'AB_NEG': 'AB-',
            'O_POS': 'O+', 'O_NEG': 'O-'
        }
        return mapping.get(self.blood_group, self.blood_group)

    class Meta:
        verbose_name_plural = 'Blood Inventories'

    def __str__(self):
        return f"{self.get_short_name()}: {self.units_available} Units ({self.get_status()})"


class BloodCamp(models.Model):
    name = models.CharField(max_length=200)
    organizer = models.CharField(max_length=200)
    city = models.CharField(max_length=100, default='Pune')
    address = models.TextField()
    date = models.DateField()
    start_time = models.CharField(max_length=50, default='09:00 AM')
    end_time = models.CharField(max_length=50, default='05:00 PM')
    contact = models.CharField(max_length=20)
    target_units = models.PositiveIntegerField(default=100)
    registered_donors = models.ManyToManyField(settings.AUTH_USER_MODEL, blank=True, related_name='registered_camps')
    created_at = models.DateTimeField(auto_now_add=True)

    def is_upcoming(self):
        return self.date >= date.today()

    def __str__(self):
        return f"{self.name} - {self.city} ({self.date})"


class BloodUnit(models.Model):
    """Traceable unit bag with Expiry Date and First-Expiry-First-Out (FEFO) tracking"""
    STATUS_CHOICES = (
        ('AVAILABLE', 'Available'),
        ('RESERVED', 'Reserved'),
        ('DISPATCHED', 'Dispatched / Fulfilled'),
        ('EXPIRED', 'Expired / Discarded'),
    )

    unit_code = models.CharField(max_length=50, unique=True, default=uuid.uuid4)
    blood_group = models.CharField(max_length=10, choices=BLOOD_GROUP_CHOICES)
    collected_date = models.DateField(default=date.today)
    expiry_date = models.DateField() # Whole blood standard shelf life: 42 days
    storage_location = models.CharField(max_length=100, default='Cold Unit Bay A1')
    donor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='donated_units')
    camp = models.ForeignKey(BloodCamp, on_delete=models.SET_NULL, null=True, blank=True, related_name='collected_units')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='AVAILABLE')
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.expiry_date and self.collected_date:
            self.expiry_date = self.collected_date + timedelta(days=42)
        super().save(*args, **kwargs)

    def is_expired(self):
        return date.today() > self.expiry_date

    def days_until_expiry(self):
        return (self.expiry_date - date.today()).days

    def __str__(self):
        return f"Bag {self.unit_code[:8]} | {self.blood_group} | Exp: {self.expiry_date} ({self.status})"


class Donation(models.Model):
    STATUS_CHOICES = (
        ('PENDING', 'Pending Medical Verification'),
        ('APPROVED', 'Approved & Collected'),
        ('REJECTED', 'Deferred / Rejected'),
        ('COMPLETED', 'Completed & Stock Credited'),
    )

    donor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='donations')
    blood_group = models.CharField(max_length=10, choices=BLOOD_GROUP_CHOICES)
    units_donated = models.PositiveIntegerField(default=1)
    donation_date = models.DateField(default=date.today)
    camp = models.ForeignKey(BloodCamp, on_delete=models.SET_NULL, null=True, blank=True, related_name='camp_donations')
    hemoglobin_level = models.FloatField(blank=True, null=True, help_text="in g/dL (Minimum 12.5 required)")
    pulse_rate = models.IntegerField(blank=True, null=True)
    blood_pressure = models.CharField(max_length=20, blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    rejection_reason = models.TextField(blank=True, null=True)
    certificate_number = models.CharField(max_length=50, blank=True, null=True)
    verified_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='verified_donations')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Donation by {self.donor.username} - {self.units_donated} Unit(s) ({self.status})"


class BloodRequest(models.Model):
    URGENCY_CHOICES = (
        ('NORMAL', 'Standard (Within 24 Hours)'),
        ('URGENT', 'Urgent (Within 6 Hours)'),
        ('CRITICAL', 'Emergency / Critical (Immediate Need)'),
    )
    STATUS_CHOICES = (
        ('PENDING', 'Pending Hospital Review'),
        ('APPROVED', 'Approved & Matched'),
        ('FULFILLED', 'Dispatched / Fulfilled (FEFO)'),
        ('REJECTED', 'Rejected / Cancelled'),
    )

    requester = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='blood_requests')
    patient_name = models.CharField(max_length=150)
    blood_group = models.CharField(max_length=10, choices=BLOOD_GROUP_CHOICES)
    units_requested = models.PositiveIntegerField(default=1)
    hospital_name = models.CharField(max_length=200)
    hospital_city = models.CharField(max_length=100, default='Pune')
    hospital_address = models.TextField(blank=True, null=True)
    doctor_in_charge = models.CharField(max_length=150, blank=True, null=True)
    urgency = models.CharField(max_length=20, choices=URGENCY_CHOICES, default='URGENT')
    clinical_reason = models.TextField(help_text="Surgery, Trauma, Thalassemia, Accident, etc.")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    fulfilled_at = models.DateTimeField(blank=True, null=True)
    fulfilled_units = models.ManyToManyField(BloodUnit, blank=True, related_name='fulfilled_requests')
    created_at = models.DateTimeField(auto_now_add=True)

    def get_compatible_donor_groups(self):
        return COMPATIBILITY_MATRIX.get(self.blood_group, [self.blood_group])

    def __str__(self):
        return f"Request #{self.id}: {self.patient_name} ({self.blood_group}) - {self.units_requested} Units [{self.urgency}]"


def sync_inventory_counts():
    """Expire outdated AVAILABLE units and synchronize BloodInventory counts with live BloodUnit stock."""
    today = date.today()
    BloodUnit.objects.filter(status='AVAILABLE', expiry_date__lt=today).update(status='EXPIRED')
    for bg_code, _ in BLOOD_GROUP_CHOICES:
        live_count = BloodUnit.objects.filter(
            blood_group=bg_code,
            status='AVAILABLE',
            expiry_date__gte=today,
        ).count()
        inv, _ = BloodInventory.objects.get_or_create(blood_group=bg_code)
        if inv.units_available != live_count:
            inv.units_available = live_count
            inv.save(update_fields=['units_available', 'updated_at'])
