from django.contrib import admin
from .models import MedicineCategory, Medicine, MedicineOrder

@admin.register(MedicineCategory)
class MedicineCategoryAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)

@admin.register(Medicine)
class MedicineAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'brand_manufacturer', 'price', 'stock_quantity', 'requires_prescription', 'requires_cold_chain')
    list_filter = ('category', 'requires_prescription', 'requires_cold_chain')
    search_fields = ('name', 'brand_manufacturer', 'composition')

@admin.register(MedicineOrder)
class MedicineOrderAdmin(admin.ModelAdmin):
    list_display = ('order_number', 'patient', 'total_amount', 'delivery_status', 'contact_phone', 'created_at')
    list_filter = ('delivery_status', 'created_at')
    search_fields = ('order_number', 'patient__username', 'contact_phone')
