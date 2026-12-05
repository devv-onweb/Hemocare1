from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, UserProfile

class UserProfileInline(admin.StackedInline):
    model = UserProfile
    can_delete = False
    verbose_name_plural = 'Clinical Profile & Vitals'

@admin.register(User)
class CustomUserAdmin(UserAdmin):
    inlines = (UserProfileInline,)
    list_display = ('username', 'email', 'get_full_name', 'role', 'blood_group', 'city', 'phone', 'is_staff')
    list_filter = ('role', 'blood_group', 'city', 'is_staff', 'is_active')
    search_fields = ('username', 'email', 'first_name', 'last_name', 'phone')
    fieldsets = UserAdmin.fieldsets + (
        ('Hemocare Clinical Info', {'fields': ('role', 'phone', 'blood_group', 'city', 'avatar')}),
    )

@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'gender', 'weight_kg', 'height_cm', 'bmi', 'emergency_contact')
    search_fields = ('user__username', 'user__email', 'emergency_contact')
