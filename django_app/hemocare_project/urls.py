from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.views.generic import RedirectView
from django.views.static import serve

from accounts import views as acc_views
from bloodbank import views as bb_views
from telemetry import views as tel_views
from consultations import views as con_views
from pharmacy import views as pharm_views
from chatbot import views as bot_views
from api import views as api_views

urlpatterns = [
    # Admin
    path('admin/', admin.site.urls),

    # Top-level Health Check (for Render / probes)
    path('health', api_views.health_check, name='health'),

    # RESTful API for React SPA Client
    path('api/', include('api.urls')),

    # Core & Auth (Accounts)
    path('', acc_views.home_view, name='home'),
    path('register/', acc_views.register_view, name='register'),
    path('login/', acc_views.login_view, name='login'),
    path('forgot-password/', acc_views.forgot_password_view, name='forgot_password'),
    path('logout/', acc_views.logout_view, name='logout'),
    path('profile/', acc_views.profile_view, name='profile'),
    path('dashboard/', acc_views.dashboard_dispatcher_view, name='dashboard'),
    path('dashboard/patient/', acc_views.patient_dashboard_view, name='patient_dashboard'),
    path('patient/dashboard/', RedirectView.as_view(pattern_name='patient_dashboard', permanent=False)),
    path('patient/dashboard', RedirectView.as_view(pattern_name='patient_dashboard', permanent=False)),
    path('dashboard/donor/', acc_views.donor_dashboard_view, name='donor_dashboard'),
    path('dashboard/doctor/', acc_views.doctor_dashboard_view, name='doctor_dashboard'),

    # Blood Bank & Emergency Command Center
    path('bloodbank/inventory/', bb_views.blood_inventory_view, name='blood_inventory'),
    path('bloodbank/request/', bb_views.request_blood_view, name='request_blood'),
    path('bloodbank/request/<int:pk>/', bb_views.request_detail_view, name='request_detail'),
    path('bloodbank/camps/', bb_views.camps_list_view, name='camps_list'),
    path('bloodbank/camps/<int:pk>/register/', bb_views.register_camp_view, name='register_camp'),
    path('bloodbank/donate/', bb_views.donate_blood_view, name='donate_blood'),
    path('bloodbank/certificate/', bb_views.donor_certificate_view, name='donor_certificate'),
    path('bloodbank/certificate/pdf/', bb_views.donor_certificate_pdf_view, name='donor_certificate_pdf'),
    path('bloodbank/command-center/', bb_views.admin_command_center_view, name='admin_command_center'),
    path('bloodbank/fulfill/<int:pk>/', bb_views.admin_fulfill_request_view, name='admin_fulfill_request'),
    path('bloodbank/reject-request/<int:pk>/', bb_views.admin_reject_request_view, name='admin_reject_request'),
    path('bloodbank/approve-donation/<int:pk>/', bb_views.admin_approve_donation_view, name='admin_approve_donation'),
    path('bloodbank/reject-donation/<int:pk>/', bb_views.admin_reject_donation_view, name='admin_reject_donation'),
    path('bloodbank/camps/create/', bb_views.admin_create_camp_view, name='admin_create_camp'),
    path('bloodbank/orders/<int:pk>/status/', bb_views.admin_update_order_status_view, name='admin_update_order_status'),

    # Telemetry & Diagnostic Lab Reports
    path('telemetry/reports/', tel_views.telemetry_reports_view, name='telemetry_reports'),
    path('telemetry/upload/', tel_views.upload_report_view, name='upload_report'),
    path('telemetry/report/<int:pk>/', tel_views.report_detail_view, name='report_detail'),
    path('telemetry/report/<int:pk>/delete/', tel_views.delete_report_view, name='delete_report'),
    path('telemetry/vitals/', tel_views.vitals_view, name='vitals_view'),

    # Consultations & Doctor Appointments
    path('consultations/doctors/', con_views.doctor_list_view, name='doctor_list'),
    path('consultations/book/<int:doctor_id>/', con_views.book_appointment_view, name='book_appointment'),
    path('consultations/my-appointments/', con_views.my_appointments_view, name='my_appointments'),
    path('consultations/doctor-appointments/', con_views.doctor_appointments_view, name='doctor_appointments'),
    path('consultations/appointment/<int:pk>/', con_views.appointment_detail_view, name='appointment_detail'),
    path('consultations/appointment/<int:pk>/cancel/', con_views.cancel_appointment_view, name='cancel_appointment'),

    # Pharmacy & Cold-Chain Delivery
    path('pharmacy/', pharm_views.medicine_list_view, name='medicine_list'),
    path('pharmacy/add/<int:medicine_id>/', pharm_views.add_to_cart_view, name='add_to_cart'),
    path('pharmacy/update/<int:medicine_id>/', pharm_views.update_cart_view, name='update_cart'),
    path('pharmacy/remove/<int:medicine_id>/', pharm_views.remove_from_cart_view, name='remove_from_cart'),
    path('pharmacy/cart/', pharm_views.cart_view, name='cart_view'),
    path('pharmacy/checkout/', pharm_views.checkout_view, name='checkout_view'),
    path('pharmacy/orders/', pharm_views.my_orders_view, name='my_orders'),
    path('pharmacy/orders/<int:pk>/', pharm_views.order_detail_view, name='order_detail'),
    path('pharmacy/orders/<int:pk>/cancel/', pharm_views.cancel_order_view, name='cancel_order'),

    # AI Health Assistant Chatbot
    path('ai-assistant/', bot_views.ai_chat_view, name='ai_chat'),
    path('api/ai-chat/', bot_views.ai_chat_api_view, name='ai_chat_api'),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static('/uploads/', document_root=settings.MEDIA_ROOT)
else:
    urlpatterns += [
        re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT}),
        re_path(r'^uploads/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT}),
    ]
