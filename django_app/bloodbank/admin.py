from django.contrib import admin
from .models import BloodInventory, BloodCamp, BloodUnit, Donation, BloodRequest

@admin.register(BloodInventory)
class BloodInventoryAdmin(admin.ModelAdmin):
    list_display = ('blood_group', 'units_available', 'critical_threshold', 'get_status', 'updated_at')
    list_filter = ('blood_group',)
    ordering = ('blood_group',)

@admin.register(BloodCamp)
class BloodCampAdmin(admin.ModelAdmin):
    list_display = ('name', 'city', 'date', 'start_time', 'end_time', 'organizer', 'target_units')
    list_filter = ('city', 'date')
    search_fields = ('name', 'organizer', 'city', 'address')

@admin.register(BloodUnit)
class BloodUnitAdmin(admin.ModelAdmin):
    list_display = ('unit_code', 'blood_group', 'collected_date', 'expiry_date', 'storage_location', 'status')
    list_filter = ('blood_group', 'status', 'expiry_date')
    search_fields = ('unit_code', 'storage_location')
    ordering = ('expiry_date',) # First Expiry First Out (FEFO) default sort!

@admin.register(Donation)
class DonationAdmin(admin.ModelAdmin):
    list_display = ('donor', 'blood_group', 'units_donated', 'donation_date', 'hemoglobin_level', 'status', 'certificate_number')
    list_filter = ('status', 'blood_group', 'donation_date')
    search_fields = ('donor__username', 'donor__email', 'certificate_number')

@admin.register(BloodRequest)
class BloodRequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'patient_name', 'blood_group', 'units_requested', 'hospital_name', 'hospital_city', 'urgency', 'status', 'created_at')
    list_filter = ('urgency', 'status', 'blood_group', 'hospital_city')
    search_fields = ('patient_name', 'hospital_name', 'doctor_in_charge', 'requester__username')
