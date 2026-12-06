import os
import sys
import django
from datetime import date, datetime, timedelta

# Initialize django environment
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hemocare_project.settings')
django.setup()

from django.contrib.auth import get_user_model
from accounts.models import UserProfile
from api.models import (
    DoctorEntity,
    UserPreferredDoctor,
    Notification,
    PatientReport,
    PatientMeeting,
    MedicineOrderRecord,
)
from bloodbank.models import BloodInventory, BloodCamp, BloodRequest

User = get_user_model()

DOCTORS_SEED_DATA = [
    # Pune
    {
        'name': 'Dr. Rajesh Kulkarni, MS',
        'specialty': 'Trauma & Critical Care Surgery',
        'hospital_name': 'Pune General Hospital',
        'phone': '+91-98222-66778',
        'email': 'dr.rkulkarni@punegeneral.org',
        'city': 'Pune',
        'address': 'Pune General Hospital, Station Road, Pune',
        'qualification': 'MBBS, MS (General & Trauma Surgery)',
        'experience_yrs': 16,
        'avatar_url': 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300',
        'is_available': True,
    },
    {
        'name': 'Dr. Ananya Joshi, MD',
        'specialty': 'Cardiologist & Vascular Specialist',
        'hospital_name': 'Sahyadri Super Specialty Hospital',
        'phone': '+91-98220-11223',
        'email': 'dr.ananya.joshi@sahyadri.org',
        'city': 'Pune',
        'address': 'Sahyadri Hospital, Deccan Gymkhana, Pune',
        'qualification': 'MBBS, MD (Cardiology), FACC',
        'experience_yrs': 12,
        'avatar_url': 'https://images.unsplash.com/photo-1594824813572-850d53c7c8c3?auto=format&fit=crop&q=80&w=300',
        'is_available': True,
    },
    {
        'name': 'Dr. Amit Deshmukh, MD',
        'specialty': 'Hematologist & Transfusion Medicine',
        'hospital_name': 'Deenanath Mangeshkar Hospital',
        'phone': '+91-98225-77889',
        'email': 'dr.amit.deshmukh@dmh.org',
        'city': 'Pune',
        'address': 'Erandwane, Near Mhatre Bridge, Pune',
        'qualification': 'MBBS, MD (Pathology & Transfusion)',
        'experience_yrs': 10,
        'avatar_url': 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=300',
        'is_available': True,
    },
    # Mumbai
    {
        'name': 'Dr. Cyrus Contractor, MD',
        'specialty': 'Hematology & Bone Marrow Transplant',
        'hospital_name': 'Tata Memorial Hospital',
        'phone': '+91-98200-44551',
        'email': 'dr.cyrus.c@tmh.gov.in',
        'city': 'Mumbai',
        'address': 'Dr. E Borges Road, Parel, Mumbai',
        'qualification': 'MBBS, MD, DM (Clinical Hematology)',
        'experience_yrs': 18,
        'avatar_url': 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300',
        'is_available': True,
    },
    {
        'name': 'Dr. Meera Merchant, MS',
        'specialty': 'General & Laparoscopic Surgeon',
        'hospital_name': 'Lilavati Hospital & Research Centre',
        'phone': '+91-98202-33445',
        'email': 'dr.meera.m@lilavatihospital.com',
        'city': 'Mumbai',
        'address': 'A-791, Bandra Reclamation, Mumbai',
        'qualification': 'MBBS, MS (General Surgery), FIAGES',
        'experience_yrs': 14,
        'avatar_url': 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300',
        'is_available': True,
    },
    {
        'name': 'Dr. Farhan Shaikh, MD',
        'specialty': 'Pediatrician & Child Hematologist',
        'hospital_name': 'Kokilaben Dhirubhai Ambani Hospital',
        'phone': '+91-98205-99881',
        'email': 'dr.farhan.shaikh@kokilabenhospital.com',
        'city': 'Mumbai',
        'address': 'Rao Saheb Achutrao Patwardhan Marg, Andheri West, Mumbai',
        'qualification': 'MBBS, MD (Pediatrics), Fellowship in Pediatric Hematology',
        'experience_yrs': 9,
        'avatar_url': 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=300',
        'is_available': True,
    },
    # Delhi
    {
        'name': 'Dr. Priya Nambiar, MD',
        'specialty': 'Hematology & Transfusion Medicine',
        'hospital_name': 'AIIMS New Delhi',
        'phone': '+91-98111-44556',
        'email': 'dr.priya.nambiar@aiims.edu',
        'city': 'Delhi',
        'address': 'Sri Aurobindo Marg, Ansari Nagar, New Delhi',
        'qualification': 'MBBS, MD (Hematology), FACP',
        'experience_yrs': 14,
        'avatar_url': 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300',
        'is_available': True,
    },
    {
        'name': 'Dr. Vikramaditya Sethi, DM',
        'specialty': 'Interventional Cardiologist',
        'hospital_name': 'Fortis Escorts Heart Institute',
        'phone': '+91-98113-77880',
        'email': 'dr.vsethi@fortishealthcare.com',
        'city': 'Delhi',
        'address': 'Okhla Road, New Delhi',
        'qualification': 'MBBS, MD, DM (Cardiology), FSCAI',
        'experience_yrs': 17,
        'avatar_url': 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=300',
        'is_available': True,
    },
    # Bangalore
    {
        'name': 'Dr. Arvind Narayanswamy, MS',
        'specialty': 'Orthopedic & Trauma Specialist',
        'hospital_name': 'Manipal Hospital Bengaluru',
        'phone': '+91-98450-11229',
        'email': 'dr.arvind.n@manipalhospitals.com',
        'city': 'Bangalore',
        'address': 'HAL Old Airport Road, Kodihalli, Bengaluru',
        'qualification': 'MBBS, MS (Orthopedics), MCh Ortho',
        'experience_yrs': 15,
        'avatar_url': 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300',
        'is_available': True,
    },
    {
        'name': 'Dr. Karthik Subramaniam, DM',
        'specialty': 'Medical Oncologist & Hematologist',
        'hospital_name': 'Aster CMI Hospital',
        'phone': '+91-98458-88992',
        'email': 'dr.karthik.s@asterhospital.com',
        'city': 'Bangalore',
        'address': 'New Airport Road, Sahakar Nagar, Bengaluru',
        'qualification': 'MBBS, MD, DM (Medical Oncology), ESMO Certified',
        'experience_yrs': 12,
        'avatar_url': 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=300',
        'is_available': True,
    },
]

def seed_api():
    print("[*] Starting Hemocare Python API Database Seeding...")

    # 1. Seed Demo Patient Account (user@hemocare.org / UserPassword123!)
    patient_user, created = User.objects.get_or_create(
        email='user@hemocare.org',
        defaults={
            'username': 'demo_patient',
            'first_name': 'Aarav',
            'last_name': 'Sharma',
            'role': 'PATIENT',
            'phone': '+91 98220 55443',
            'blood_group': 'O_POS',
            'city': 'Pune',
        }
    )
    patient_user.set_password('UserPassword123!')
    patient_user.role = 'PATIENT'
    patient_user.save()

    profile, _ = UserProfile.objects.get_or_create(
        user=patient_user,
        defaults={
            'dob': date(1996, 4, 18),
            'gender': 'MALE',
            'weight_kg': 68.5,
            'height_cm': 176.0,
            'address': 'Flat 402, Rohan Nilay, Aundh, Pune, Maharashtra',
            'emergency_contact': '+91 98220 11998',
            'existing_conditions': 'Mild intermittent allergic rhinitis',
            'allergies': 'Penicillin (mild rash)',
        }
    )
    profile.save()
    print("[OK] Demo Patient: user@hemocare.org / UserPassword123!")

    # 2. Seed Admin (admin@bloodbank.org / AdminPassword123!)
    admin_user, _ = User.objects.get_or_create(
        email='admin@bloodbank.org',
        defaults={
            'username': 'bloodbank_admin',
            'first_name': 'Medical',
            'last_name': 'Administrator',
            'role': 'ADMIN',
            'phone': '+91 98220 11223',
            'blood_group': 'O_NEG',
            'city': 'Pune',
            'is_staff': True,
            'is_superuser': False,
        }
    )
    admin_user.set_password('AdminPassword123!')
    admin_user.role = 'ADMIN'
    admin_user.is_staff = True
    admin_user.is_superuser = False
    admin_user.save()
    print("[OK] Demo Admin: admin@bloodbank.org / AdminPassword123!")

    # 2b. Seed Dedicated Super User (superuser@hemocare.org / SuperUserPassword123!)
    super_user, _ = User.objects.get_or_create(
        email='superuser@hemocare.org',
        defaults={
            'username': 'system_superuser',
            'first_name': 'System',
            'last_name': 'SuperUser',
            'role': 'ADMIN',
            'phone': '+91 98220 99000',
            'blood_group': 'O_POS',
            'city': 'Pune',
            'is_staff': True,
            'is_superuser': True,
        }
    )
    super_user.set_password('SuperUserPassword123!')
    super_user.role = 'ADMIN'
    super_user.is_staff = True
    super_user.is_superuser = True
    super_user.save()
    UserProfile.objects.get_or_create(user=super_user)
    print("[OK] Demo Super User: superuser@hemocare.org / SuperUserPassword123!")

    # 3. Seed Hospital (hospital@aiims.edu / HospitalPassword123!)
    hosp_user, _ = User.objects.get_or_create(
        email='hospital@aiims.edu',
        defaults={
            'username': 'aiims_coordinator',
            'first_name': 'AIIMS Emergency',
            'last_name': 'Coordinator',
            'role': 'HOSPITAL',
            'phone': '+91 98110 33445',
            'blood_group': 'A_POS',
            'city': 'Delhi',
        }
    )
    hosp_user.set_password('HospitalPassword123!')
    hosp_user.role = 'HOSPITAL'
    hosp_user.save()
    hosp_profile, _ = UserProfile.objects.get_or_create(user=hosp_user)
    if not hosp_profile.hospital_name:
        hosp_profile.hospital_name = 'AIIMS New Delhi'
        hosp_profile.address = 'Sri Aurobindo Marg, Ansari Nagar, New Delhi'
        hosp_profile.save()
    print("[OK] Demo Hospital: hospital@aiims.edu / HospitalPassword123! (AIIMS New Delhi)")

    # 4. Seed Donor (donor.aarav@example.com / DonorPassword123!)
    donor_user, _ = User.objects.get_or_create(
        email='donor.aarav@example.com',
        defaults={
            'username': 'voluntary_donor_aarav',
            'first_name': 'Aarav',
            'last_name': 'Deshmukh',
            'role': 'DONOR',
            'phone': '+91 98224 88776',
            'blood_group': 'O_NEG',
            'city': 'Pune',
        }
    )
    donor_user.set_password('DonorPassword123!')
    donor_user.role = 'DONOR'
    donor_user.save()
    print("[OK] Demo Donor: donor.aarav@example.com / DonorPassword123!")

    # 5. Seed Specialist Doctors Catalog
    first_doc = None
    for doc_info in DOCTORS_SEED_DATA:
        doc, _ = DoctorEntity.objects.get_or_create(
            name=doc_info['name'],
            defaults=doc_info
        )
        if not first_doc:
            first_doc = doc
    print(f"[OK] Doctor Directory Seeded: {DoctorEntity.objects.count()} specialists active across Pune, Mumbai, Delhi, Bangalore.")

    # Link Preferred Doctor for demo patient
    if first_doc:
        UserPreferredDoctor.objects.get_or_create(
            user=patient_user,
            defaults={'doctor': first_doc}
        )

    # 6. Seed Demo Notifications for Patient
    notif_data = [
        ('health_tip', 'Welcome to Hemocare Health Network', 'Your profile and Health Passport are active. Access your CBC reports and order cold-chain medicines anytime.'),
        ('camp_alert', 'Upcoming Blood Donation Drive: Hadapsar IT Park', 'Join our voluntary blood donation drive on Oct 17 at SP Infocity, Hadapsar, Pune. Every donation saves up to 3 lives!'),
        ('medicine_reminder', 'Daily Hematinic Schedule Reminder', 'Please remember to take your prescribed Iron & Folic Acid supplement with water before meals.'),
        ('order_status', 'Cold-Chain Medicine Order Dispatched', 'Your hematinic prescription order (ID: #HM-2026-902) is verified and dispatched in temperature-regulated packaging.'),
    ]
    for n_type, title, msg in notif_data:
        Notification.objects.get_or_create(
            patient=patient_user,
            title=title,
            defaults={'type': n_type, 'message': msg, 'read': False}
        )
    print(f"[OK] Notifications Seeded: {Notification.objects.filter(patient=patient_user).count()} records.")

    # 7. Seed Sample Reports for Patient
    sample_reports = [
        {
            'file_name': 'CBC_Routine_Panel_Oct2026.pdf',
            'file_type': 'application/pdf',
            'file_size': 185420,
            'summary': "Automated CBC analysis shows Hemoglobin at 13.8 g/dL (Normal). Platelet count at 245,000 /mcL. All red and white blood cell parameters fall within standard physiological reference thresholds.",
            'abnormal_values': [],
            'risk_flags': [],
            'suggested_step': "Maintain balanced diet and hydration. Schedule routine follow-up CBC in 6 months.",
            'is_flagged': False,
        },
        {
            'file_name': 'Pathology_Hematology_Screening.pdf',
            'file_type': 'application/pdf',
            'file_size': 240110,
            'summary': "Hemocare AI detected mild microcytic anemia indicators. Hemoglobin recorded at 11.2 g/dL (Below normal reference). Platelets and WBC remain stable.",
            'abnormal_values': [
                {
                    'parameter': 'Hemoglobin (Hb)',
                    'value': '11.2 g/dL',
                    'normalRange': '13.0 - 17.5 g/dL (M) / 12.0 - 15.5 g/dL (F)',
                    'status': 'LOW',
                    'clinicalImpact': 'Mild iron deficiency anemia. Not eligible for blood donation until Hb >= 12.5 g/dL.',
                }
            ],
            'risk_flags': ['MILD ANEMIA: Hemoglobin lower than optimal adult baseline.'],
            'suggested_step': "Consult your hematologist for dietary iron supplements and repeat CBC after 4 weeks.",
            'is_flagged': True,
        }
    ]
    for rep in sample_reports:
        PatientReport.objects.get_or_create(
            user=patient_user,
            file_name=rep['file_name'],
            defaults=rep
        )
    print(f"[OK] Sample Reports Seeded: {PatientReport.objects.filter(user=patient_user).count()} records.")

    # 8. Seed Sample Meeting
    if first_doc:
        PatientMeeting.objects.get_or_create(
            patient=patient_user,
            doctor=first_doc,
            defaults={
                'scheduled_at': datetime.utcnow() + timedelta(days=2, hours=3),
                'mode': 'VIDEO',
                'status': 'SCHEDULED',
                'notes': 'Follow up on mild fatigue and CBC parameter review.',
                'join_link': 'https://meet.google.com/hmo-492-care',
            }
        )

    # 9. Seed Sample Medicine Order
    MedicineOrderRecord.objects.get_or_create(
        patient=patient_user,
        delivery_address='Flat 402, Rohan Nilay, Aundh, Pune, Maharashtra',
        defaults={
            'items': [
                {'id': '1', 'name': 'Autrin Iron & Folic Acid', 'price': 210.0, 'quantity': 2},
                {'id': '3', 'name': 'Dexorange Hematinic Tonic', 'price': 175.0, 'quantity': 1},
            ],
            'total_amount': 595.00,
            'status': 'Out for Delivery',
        }
    )
    # 10. Seed sample hospital-specific BloodRequest for AIIMS New Delhi
    BloodRequest.objects.get_or_create(
        patient_name='Rohan Mehra',
        hospital_name='AIIMS New Delhi',
        defaults={
            'requester': patient_user,
            'blood_group': 'O_POS',
            'units_requested': 2,
            'hospital_city': 'Delhi',
            'urgency': 'URGENT',
            'clinical_reason': 'Scheduled surgery standby blood units at AIIMS New Delhi.',
            'status': 'PENDING',
        }
    )
    print("[OK] Sample Meeting, Medicine Order & Hospital Blood Request Seeded.")
    print("=====================================================================")
    print("[SUCCESS] Hemocare Python API Database Seeding Complete!")
    print("=====================================================================")

if __name__ == '__main__':
    seed_api()
