from django.contrib import admin
from .models import LabReport, VitalsLog

@admin.register(LabReport)
class LabReportAdmin(admin.ModelAdmin):
    list_display = ('id', 'patient', 'report_title', 'test_date', 'hemoglobin', 'platelets', 'wbc_count', 'risk_level')
    list_filter = ('risk_level', 'test_date')
    search_fields = ('patient__username', 'patient__email', 'report_title', 'lab_name')

@admin.register(VitalsLog)
class VitalsLogAdmin(admin.ModelAdmin):
    list_display = ('patient', 'systolic_bp', 'diastolic_bp', 'heart_rate', 'spo2', 'temperature', 'recorded_at')
    list_filter = ('recorded_at',)
    search_fields = ('patient__username',)
