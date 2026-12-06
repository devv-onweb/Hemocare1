from django.urls import path
from . import views

urlpatterns = [
    # Health checks
    path('health', views.health_check, name='api_health_check'),

    # Auth routes
    path('auth/register', views.auth_register, name='api_auth_register'),
    path('auth/register-user', views.auth_register, name='api_auth_register_user'),
    path('auth/login', views.auth_login, name='api_auth_login'),
    path('auth/me', views.auth_me, name='api_auth_me'),
    path('auth/profile', views.auth_profile_update, name='api_auth_profile'),
    path('auth/change-password', views.auth_change_password, name='api_auth_change_password'),
    path('auth/forgot-password', views.auth_forgot_password, name='api_auth_forgot_password'),
    path('auth/reset-password', views.auth_reset_password, name='api_auth_reset_password'),
    path('auth/test-email', views.auth_test_email, name='api_auth_test_email'),

    # Patient Profile
    path('patient/profile', views.patient_profile_view, name='api_patient_profile'),
    path('user/profile', views.patient_profile_view, name='api_user_profile'),

    # Patient Medicines & Orders
    path('patient/medicines', views.patient_medicines_list, name='api_patient_medicines'),
    path('patient/medicines/order', views.patient_place_order, name='api_patient_place_order'),
    path('patient/orders', views.patient_orders_list, name='api_patient_orders'),

    # Doctors, Preferred Doctor & Messages (both /patient/* and /user/* aliases)
    path('patient/doctors', views.patient_doctors_list, name='api_patient_doctors'),
    path('patient/doctors/<int:doctor_id>/prefer', views.patient_prefer_doctor, name='api_patient_prefer_doctor'),
    path('patient/doctors/<int:doctor_id>/messages', views.patient_doctor_messages, name='api_patient_doctor_messages'),
    path('user/doctors', views.patient_doctors_list, name='api_user_doctors'),
    path('user/doctors/<int:doctor_id>/prefer', views.patient_prefer_doctor, name='api_user_prefer_doctor'),
    path('user/doctors/<int:doctor_id>/messages', views.patient_doctor_messages, name='api_user_doctor_messages'),

    # Consultations & Meetings
    path('patient/meetings', views.patient_meetings, name='api_patient_meetings'),
    path('user/meetings', views.patient_meetings, name='api_user_meetings'),

    # Blood Donation Camps & User Donation Registration
    path('patient/camps', views.patient_camps_list, name='api_patient_camps'),
    path('patient/donations', views.patient_donations_api, name='api_patient_donations'),

    # Health Notifications
    path('patient/notifications', views.patient_notifications_list, name='api_patient_notifications'),
    path('patient/notifications/read-all', views.patient_notifications_read_all, name='api_patient_notifications_read_all'),
    path('patient/notifications/<int:notif_id>/read', views.patient_notification_read, name='api_patient_notification_read'),
    path('patient/notifications/<int:notif_id>', views.patient_notification_delete, name='api_patient_notification_delete'),
    path('patient/notifications/tip', views.patient_notification_generate_tip, name='api_patient_notification_tip'),

    # User Notifications aliases
    path('user/notifications', views.patient_notifications_list, name='api_user_notifications'),
    path('user/notifications/<int:notif_id>/read', views.patient_notification_read, name='api_user_notification_read'),

    # Pathology Reports & AI Diagnosis
    path('patient/reports', views.patient_reports_list, name='api_patient_reports'),
    path('patient/reports/upload', views.patient_reports_list, name='api_patient_reports_upload'),
    path('patient/reports/<int:report_id>', views.patient_report_delete, name='api_patient_report_delete'),
    path('user/reports', views.patient_reports_list, name='api_user_reports'),
    path('user/reports/<int:report_id>', views.patient_report_delete, name='api_user_report_delete'),

    # AI Health Chatbot
    path('chatbot/message', views.chatbot_message_view, name='api_chatbot_message'),
    path('chatbot/history', views.chatbot_history_view, name='api_chatbot_history'),
    path('patient/chatbot', views.chatbot_message_view, name='api_patient_chatbot'),
    path('patient/chatbot/message', views.chatbot_message_view, name='api_patient_chatbot_message'),
    path('patient/chatbot/history', views.chatbot_history_view, name='api_patient_chatbot_history'),
    path('donor/eligibility', views.donor_eligibility_prediction_view, name='api_donor_eligibility'),

    # Blood Inventory & Emergency Requisitions
    path('inventory', views.blood_inventory_api, name='api_blood_inventory'),
    path('requests', views.blood_requests_api, name='api_blood_requests'),
    path('requests/<int:req_id>/fulfill', views.blood_request_fulfill_api, name='api_blood_request_fulfill'),
    path('requests/<int:req_id>/reject', views.blood_request_reject_api, name='api_blood_request_reject'),

    # Dedicated Doctor Portal Endpoints
    path('doctor/profile', views.doctor_profile_api, name='api_doctor_profile'),
    path('doctor/appointments', views.doctor_appointments_api, name='api_doctor_appointments'),
    path('doctor/appointments/<int:meeting_id>/status', views.doctor_appointment_status_api, name='api_doctor_appointment_status'),
    path('doctor/patients', views.doctor_patients_api, name='api_doctor_patients'),
    path('doctor/chats/<int:patient_id>', views.doctor_patient_chat_api, name='api_doctor_patient_chat'),

    # Dedicated Hospital & Admin Portal Endpoints
    path('hospitals', views.hospitals_catalog_api, name='api_hospitals_catalog'),
    path('hospital/profile', views.hospital_profile_api, name='api_hospital_profile'),
    path('hospital/accounts', views.hospital_accounts_api, name='api_hospital_accounts'),
    path('hospital/overview', views.hospital_overview_api, name='api_hospital_overview'),
    path('hospital/requests', views.hospital_requests_api, name='api_hospital_requests'),
    path('hospital/requests/<int:req_id>/accept', views.hospital_request_action_api, {'action': 'accept'}, name='api_hospital_request_accept'),
    path('hospital/requests/<int:req_id>/fulfill', views.hospital_request_action_api, {'action': 'fulfill'}, name='api_hospital_request_fulfill'),
    path('hospital/requests/<int:req_id>/reject', views.hospital_request_action_api, {'action': 'reject'}, name='api_hospital_request_reject'),
    path('hospital/doctors', views.hospital_doctors_api, name='api_hospital_doctors'),
    path('hospital/doctors/<int:doctor_id>', views.hospital_doctor_detail_api, name='api_hospital_doctor_detail'),
    path('hospital/inventory', views.hospital_inventory_api, name='api_hospital_inventory'),
    path('hospital/donations', views.hospital_donations_api, name='api_hospital_donations'),
    path('hospital/donations/<int:donation_id>/approve', views.hospital_donation_action_api, {'action': 'approve'}, name='api_hospital_donation_approve'),
    path('hospital/donations/<int:donation_id>/reject', views.hospital_donation_action_api, {'action': 'reject'}, name='api_hospital_donation_reject'),
    path('hospital/camps', views.hospital_camps_api, name='api_hospital_camps'),

    # Unified Admin System Console Endpoints
    path('admin/dashboard', views.superuser_dashboard_api, name='api_admin_dashboard'),
    path('admin/users/<int:user_id>/toggle-active', views.superuser_toggle_user_active_api, name='api_admin_toggle_user_active'),
    path('superuser/dashboard', views.superuser_dashboard_api, name='api_superuser_dashboard'),
    path('superuser/users/<int:user_id>/toggle-active', views.superuser_toggle_user_active_api, name='api_superuser_toggle_user_active'),
]
