from django.db import models
from django.conf import settings

class MedicineCategory(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True, null=True)

    class Meta:
        verbose_name_plural = 'Medicine Categories'

    def __str__(self):
        return self.name


class Medicine(models.Model):
    category = models.ForeignKey(MedicineCategory, on_delete=models.CASCADE, related_name='medicines')
    name = models.CharField(max_length=200)
    brand_manufacturer = models.CharField(max_length=200, default='Sun Pharma / Cipla')
    dosage_form = models.CharField(max_length=100, default='Tablets (Strip of 10)')
    composition = models.CharField(max_length=255, default='Active Pharmaceutical Ingredient')
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    stock_quantity = models.PositiveIntegerField(default=50)
    requires_prescription = models.BooleanField(default=False)
    requires_cold_chain = models.BooleanField(default=False, help_text="Stored at 2°C - 8°C")
    image = models.ImageField(upload_to='medicines/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def is_in_stock(self):
        return self.stock_quantity > 0

    def __str__(self):
        return f"{self.name} - ₹{self.price} ({self.stock_quantity} in stock)"


class MedicineOrder(models.Model):
    STATUS_CHOICES = (
        ('PLACED', 'Order Placed & Verified'),
        ('PACKED', 'Packed in Insulated Container'),
        ('DISPATCHED_COLD_CHAIN', 'Dispatched with Cold-Chain Telemetry'),
        ('OUT_FOR_DELIVERY', 'Out for Doorstep Delivery'),
        ('DELIVERED', 'Delivered Successfully'),
        ('CANCELLED', 'Order Cancelled'),
    )

    patient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='medicine_orders')
    order_number = models.CharField(max_length=50, unique=True)
    items_json = models.JSONField(help_text="Snapshot of ordered medicines, quantity, price")
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    delivery_address = models.TextField()
    contact_phone = models.CharField(max_length=20)
    delivery_status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='PLACED')
    tracking_number = models.CharField(max_length=100, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Order #{self.order_number} by {self.patient.username} - ₹{self.total_amount} [{self.delivery_status}]"
