import os
import sys
import django
from datetime import date, timedelta

# Set up Django environment
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hemocare_project.settings')
django.setup()

from django.contrib.auth import get_user_model
from accounts.models import UserProfile
from bloodbank.models import BloodInventory, BloodCamp, BloodUnit, Donation, BloodRequest, sync_inventory_counts
from telemetry.models import LabReport, VitalsLog
from consultations.models import Doctor, Appointment, ConsultationMessage
from pharmacy.models import MedicineCategory, Medicine, MedicineOrder
from chatbot.models import ChatSession, ChatMessage

User = get_user_model()

def seed():
    print("[*] Starting Hemocare SPPU Project Database Seeding...")

    # 1. Create Admin
    admin_user, created = User.objects.get_or_create(
        username='admin',
        defaults={
            'email': 'admin@hemocare.org',
            'first_name': 'Medical',
            'last_name': 'Administrator',
            'role': 'ADMIN',
            'city': 'Pune',
            'phone': '+91 98220 11223',
            'is_staff': True,
            'is_superuser': True
        }
    )
    if created:
        admin_user.set_password('admin123')
        admin_user.save()
        UserProfile.objects.create(user=admin_user, address='Ruby Hall Clinic Campus, Sassoon Road, Pune')
    print("[OK] Admin User: admin / admin123")

    # 2. Create Doctors
    doc_user1, created = User.objects.get_or_create(
        username='dr_sharma',
        defaults={
            'email': 'dr.sharma@hemocare.org',
            'first_name': 'Rajesh',
            'last_name': 'Sharma',
            'role': 'DOCTOR',
            'blood_group': 'B_POS',
            'city': 'Pune',
            'phone': '+91 98221 44556'
        }
    )
    if created:
        doc_user1.set_password('doctor123')
        doc_user1.save()
        UserProfile.objects.create(user=doc_user1, address='Sahyadri Speciality Hospital, Deccan Gymkhana, Pune')
        Doctor.objects.create(
            user=doc_user1,
            specialty='HEMATOLOGIST',
            hospital_name='Sahyadri Super Speciality Hospital, Pune',
            experience_years=12,
            qualification='MBBS, MD (Internal Medicine), DM (Clinical Hematology)',
            consultation_fee=1000.00,
            bio='Specialist in Anemia management, Thalassemia, Coagulation disorders, and Bone Marrow evaluation.',
            is_available_today=True
        )
    print("[OK] Doctor: dr_sharma / doctor123")

    doc_user2, created = User.objects.get_or_create(
        username='dr_ananya',
        defaults={
            'email': 'dr.ananya@hemocare.org',
            'first_name': 'Ananya',
            'last_name': 'Deshmukh',
            'role': 'DOCTOR',
            'blood_group': 'O_POS',
            'city': 'Pune',
            'phone': '+91 98222 77889'
        }
    )
    if created:
        doc_user2.set_password('doctor123')
        doc_user2.save()
        UserProfile.objects.create(user=doc_user2, address='Jehangir Hospital, Bund Garden Road, Pune')
        Doctor.objects.create(
            user=doc_user2,
            specialty='TRANSFUSION_MEDICINE',
            hospital_name='Jehangir Hospital Blood Centre, Pune',
            experience_years=9,
            qualification='MBBS, MD (Transfusion Medicine)',
            consultation_fee=850.00,
            bio='Expert in Blood Component Therapy, Apheresis, and Emergency Transfusion protocols.',
            is_available_today=True
        )
    print("[OK] Doctor: dr_ananya / doctor123")

    # 3. Create Donors
    donor_user, created = User.objects.get_or_create(
        username='rahul_donor',
        defaults={
            'email': 'rahul.donor@gmail.com',
            'first_name': 'Rahul',
            'last_name': 'Patil',
            'role': 'DONOR',
            'blood_group': 'O_NEG',
            'city': 'Pune',
            'phone': '+91 98900 12345'
        }
    )
    if created:
        donor_user.set_password('donor123')
        donor_user.save()
        UserProfile.objects.create(
            user=donor_user,
            dob=date(1998, 5, 14),
            gender='MALE',
            weight_kg=72.5,
            height_cm=176.0,
            address='Flat 402, Shivajinagar, Pune',
            emergency_contact='+91 98900 99999',
            last_donation_date=date.today() - timedelta(days=62)
        )
    print("[OK] Donor: rahul_donor / donor123")

    # 4. Create Patients
    patient_user, created = User.objects.get_or_create(
        username='priya_patient',
        defaults={
            'email': 'priya.patient@gmail.com',
            'first_name': 'Priya',
            'last_name': 'Kulkarni',
            'role': 'PATIENT',
            'blood_group': 'A_POS',
            'city': 'Pune',
            'phone': '+91 97654 32100'
        }
    )
    if created:
        patient_user.set_password('patient123')
        patient_user.save()
        UserProfile.objects.create(
            user=patient_user,
            dob=date(2001, 8, 22),
            gender='FEMALE',
            weight_kg=54.0,
            height_cm=162.0,
            address='B-304, Green Acres, Kothrud, Pune',
            emergency_contact='+91 97654 00000',
            existing_conditions='Iron Deficiency Anemia, Occasional fatigue',
            allergies='Penicillin'
        )
    print("[OK] Patient: priya_patient / patient123")

    # 5. Initialize Blood Inventory & Matching Traceable FEFO Blood Units
    inventory_data = [
        ('A_POS', 14, 5),
        ('A_NEG', 4, 3),
        ('B_POS', 18, 5),
        ('B_NEG', 3, 3),
        ('AB_POS', 8, 3),
        ('AB_NEG', 2, 2),
        ('O_POS', 22, 6),
        ('O_NEG', 5, 3),
    ]
    for bg, units, crit in inventory_data:
        BloodInventory.objects.update_or_create(
            blood_group=bg,
            defaults={'units_available': units, 'critical_threshold': crit}
        )

    # 6. Seed Blood Camps in Pune
    camps_data = [
        ("Rotary Club Mega Blood Drive", "Rotary Club Pune Central", "Pune", "Fergusson College Main Quadrangle, FC Road, Pune", date.today() + timedelta(days=3), "09:00 AM", "05:00 PM", "+91 98220 55667", 150),
        ("Kothrud Community Health & Blood Camp", "Kothrud Citizens Welfare Forum", "Pune", "Yashwantrao Chavan Natyagruha, Kothrud, Pune", date.today() + timedelta(days=7), "08:30 AM", "04:30 PM", "+91 98221 88990", 120),
        ("Hadapsar IT Park Emergency Blood Drive", "Magarpatta City Welfare Trust", "Pune", "Mega Center, Cybercity Tower 4, Hadapsar, Pune", date.today() + timedelta(days=12), "10:00 AM", "06:00 PM", "+91 98222 11223", 200),
        ("Viman Nagar Youth Blood Drive", "Symbiosis Health Care Foundation", "Pune", "Sakore Nagar Sports Complex, Viman Nagar, Pune", date.today() + timedelta(days=18), "09:00 AM", "04:00 PM", "+91 98223 44556", 100),
    ]
    for name, org, city, addr, d, st, et, phone, target in camps_data:
        camp, _ = BloodCamp.objects.get_or_create(
            name=name,
            defaults={
                'organizer': org, 'city': city, 'address': addr, 'date': d,
                'start_time': st, 'end_time': et, 'contact': phone, 'target_units': target
            }
        )
    print("[OK] Blood Donation Camps across Pune seeded")

    # 7. Seed FEFO Traceable Blood Units matching BloodInventory counts
    BloodUnit.objects.all().delete()
    for bg, unit_count, _ in inventory_data:
        short_code = bg.replace('_POS', '+').replace('_NEG', '-')
        for idx in range(unit_count):
            # Vary days left from 5 to 38 so FEFO expiry ordering is clearly visible
            days_left = 5 + ((idx * 3) % 34)
            col_date = date.today() - timedelta(days=(42 - days_left))
            exp_date = col_date + timedelta(days=42)
            BloodUnit.objects.create(
                blood_group=bg,
                collected_date=col_date,
                expiry_date=exp_date,
                storage_location=f'Bay {short_code}-{(idx % 4) + 1}',
                status='AVAILABLE'
            )
    sync_inventory_counts()
    print("[OK] Blood Inventory & matching FEFO Blood Units synchronized")

    # 8. Seed Pharmacy Medicine Catalog
    cat_hema, _ = MedicineCategory.objects.get_or_create(name='Hematology & Iron Therapy', defaults={'description': 'Treatments for anemia, low hemoglobin, and iron deficiency'})
    cat_coag, _ = MedicineCategory.objects.get_or_create(name='Coagulants & Hemostatics', defaults={'description': 'Medications to prevent and treat excessive bleeding'})
    cat_supp, _ = MedicineCategory.objects.get_or_create(name='Essential Vitamins & Supplements', defaults={'description': 'Folic acid, B12, and blood building multivitamins'})
    cat_spec, _ = MedicineCategory.objects.get_or_create(name='Specialty Blood Care', defaults={'description': 'Iron chelators, colony stimulating factors'})

    medicines = [
        (cat_hema, "Autrin Iron & Folic Acid", "Pfizer", "Capsules (Strip of 30)", "Ferrous Fumarate + Folic Acid + Vitamin B12", 210.00, 120, False, False),
        (cat_hema, "Orofer XT Suspension", "Emcure Pharmaceuticals", "Syrup (200ml)", "Elemental Iron + Folic Acid", 185.00, 80, False, False),
        (cat_hema, "Dexorange Hematinic Tonic", "Franco-Indian", "Oral Liquid (200ml)", "Ferric Ammonium Citrate + Cyanocobalamin + Folic Acid", 175.00, 95, False, False),
        (cat_hema, "Erypro 4000 IU Injection", "Biocon", "Prefilled Syringe", "Recombinant Human Erythropoietin", 1250.00, 45, True, True),
        (cat_coag, "Pause 500mg (Tranexamic Acid)", "Emcure", "Tablets (Strip of 10)", "Tranexamic Acid 500mg", 145.00, 70, True, False),
        (cat_coag, "Botroclot Topical Solution", "Juggat Pharma", "Topical Solution (10ml)", "Haemocoagulase Aqueous Solution", 160.00, 60, True, False),
        (cat_supp, "Folvite 5mg", "Pfizer", "Tablets (Strip of 45)", "Folic Acid 5mg (Vitamin B9)", 85.00, 200, False, False),
        (cat_supp, "Neurobion Forte", "Procter & Gamble Health", "Tablets (Strip of 30)", "Vitamin B Complex with B12", 42.00, 250, False, False),
        (cat_spec, "Desirox 500mg", "Cipla", "Dispersible Tablets (Strip of 30)", "Deferasirox 500mg (Iron Chelator)", 2800.00, 30, True, False),
    ]

    for cat, name, mfg, form, comp, price, stock, rx, cold in medicines:
        Medicine.objects.get_or_create(
            name=name,
            defaults={
                'category': cat, 'brand_manufacturer': mfg, 'dosage_form': form,
                'composition': comp, 'price': price, 'stock_quantity': stock,
                'requires_prescription': rx, 'requires_cold_chain': cold,
                'description': f"Clinically tested {name} for optimal hematological care and therapeutic outcome."
            }
        )
    print("[OK] Pharmacy Medicine Catalog seeded")

    # 9. Seed Sample Lab Telemetry Report for Priya
    lab_report, _ = LabReport.objects.get_or_create(
        patient=patient_user,
        report_title="Comprehensive CBC & Iron Profile",
        defaults={
            'test_date': date.today() - timedelta(days=4),
            'lab_name': "Metropolis Diagnostic Laboratory, Kothrud, Pune",
            'hemoglobin': 9.4,
            'rbc_count': 3.8,
            'wbc_count': 6500,
            'platelets': 240,
            'hematocrit': 31.5
        }
    )
    print("[OK] Diagnostic Lab Report and AI Telemetry Synopsis seeded")

    # 10. Seed Vitals for Priya
    VitalsLog.objects.get_or_create(
        patient=patient_user,
        defaults={
            'systolic_bp': 118,
            'diastolic_bp': 76,
            'heart_rate': 74,
            'blood_glucose': 96.0,
            'spo2': 99.0,
            'temperature': 98.4,
            'notes': 'Normal baseline vitals. Pulse and SpO2 stable.'
        }
    )

    # 11. Seed Doctor Appointment & Consultation Message for Priya with Dr. Sharma
    appt, _ = Appointment.objects.get_or_create(
        patient=patient_user,
        doctor=doc_user1.doctor_profile,
        appointment_date=date.today() + timedelta(days=2),
        defaults={
            'appointment_time': '11:00 AM - 11:30 AM',
            'consultation_type': 'VIDEO',
            'status': 'SCHEDULED',
            'patient_notes': 'Consultation regarding low hemoglobin (9.4 g/dL) and dietary iron intake plan.',
            'meeting_link': 'https://meet.google.com/hmo-sharma-pune'
        }
    )
    if not ConsultationMessage.objects.filter(appointment=appt).exists():
        ConsultationMessage.objects.create(
            appointment=appt,
            sender=patient_user,
            receiver=doc_user1,
            message='Hello Doctor, I uploaded my recent CBC report showing Hb 9.4 g/dL. Should I start iron supplements?'
        )
    print("[OK] Specialist Teleconsultation Appointment seeded")

    # 11b. Seed Sample Cold-Chain Medicine Order for Priya
    MedicineOrder.objects.get_or_create(
        order_number='HC-MED-DEMO2026',
        defaults={
            'patient': patient_user,
            'items_json': [
                {'id': 1, 'name': 'Autrin Iron & Folic Acid', 'dosage_form': 'Capsules (Strip of 30)', 'price': 210.0, 'quantity': 1, 'subtotal': 210.0}
            ],
            'total_amount': 210.00,
            'delivery_address': 'B-304, Green Acres, Kothrud, Pune',
            'contact_phone': '+91 97654 32100',
            'delivery_status': 'DISPATCHED_COLD_CHAIN',
            'tracking_number': 'TRK-PUNE-DEMO01',
        }
    )
    print("[OK] Sample Cold-Chain Medicine Order seeded")

    # 12. Seed Blood Request
    BloodRequest.objects.get_or_create(
        patient_name="Sanjay Kulkarni",
        requester=patient_user,
        defaults={
            'blood_group': 'A_POS',
            'units_requested': 2,
            'hospital_name': 'Sahyadri Hospital, Deccan, Pune',
            'hospital_city': 'Pune',
            'hospital_address': 'Plot No 30-C, Karve Road, Deccan Gymkhana, Pune',
            'doctor_in_charge': 'Dr. V. Kelkar',
            'urgency': 'URGENT',
            'clinical_reason': 'Scheduled elective orthopedic surgery requiring cross-matched standby PRBC units.',
            'status': 'APPROVED'
        }
    )
    print("[OK] Blood Requisition seeded")

    # 13. Seed Donor Donation Record & Certificate for Rahul
    Donation.objects.get_or_create(
        donor=donor_user,
        blood_group='O_NEG',
        donation_date=date.today() - timedelta(days=62),
        defaults={
            'units_donated': 1,
            'hemoglobin_level': 14.8,
            'pulse_rate': 70,
            'blood_pressure': '120/80',
            'status': 'COMPLETED',
            'certificate_number': 'HEMO-PUNE-2026-0984',
            'verified_by': admin_user
        }
    )
    print("[OK] Donor History & Certificate seeded")

    print("\n============================================================")
    print("ALL HEMOCARE SPPU PROJECT DATA SEEDED SUCCESSFULLY!")
    print("============================================================")
    print("TEST LOGIN CREDENTIALS:")
    print("  * Admin:      admin / admin123")
    print("  * Doctor:     dr_sharma / doctor123")
    print("  * Donor:      rahul_donor / donor123")
    print("  * Patient:    priya_patient / patient123")
    print("============================================================")

if __name__ == '__main__':
    seed()
