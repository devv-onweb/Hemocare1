import prisma from '../src/config/db.js';
import bcrypt from 'bcryptjs';

async function main() {
  console.log('🌱 Seeding Hemocare Management System database...');

  // 1. Clear existing records safely
  await prisma.notification.deleteMany();
  await prisma.doctorMessage.deleteMany();
  await prisma.meeting.deleteMany();
  await prisma.medicineOrder.deleteMany();
  await prisma.medicine.deleteMany();
  await prisma.report.deleteMany();
  await prisma.chatMessage.deleteMany();
  await prisma.userProfile.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.camp.deleteMany();
  await prisma.user.deleteMany();

  // 2. Seed 15 Doctors across Pune, Mumbai, Delhi, Bangalore, Hyderabad
  console.log('👨‍⚕️ Seeding 15 Doctors across 5 major cities...');
  const doctorsData = [
    // Pune
    {
      name: 'Dr. Rajesh Kulkarni, MS',
      specialty: 'Trauma & Critical Care Surgery',
      hospital_name: 'Pune General Hospital',
      phone: '+91-98222-66778',
      email: 'dr.rkulkarni@punegeneral.org',
      city: 'Pune',
      qualification: 'MBBS, MS (General & Trauma Surgery)',
      experience_yrs: 16,
      avatar_url: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    {
      name: 'Dr. Ananya Joshi, MD',
      specialty: 'Cardiologist & Vascular Specialist',
      hospital_name: 'Sahyadri Super Specialty Hospital',
      phone: '+91-98220-11223',
      email: 'dr.ananya.joshi@sahyadri.org',
      city: 'Pune',
      qualification: 'MBBS, MD (Cardiology), FACC',
      experience_yrs: 12,
      avatar_url: 'https://images.unsplash.com/photo-1594824813572-850d53c7c8c3?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    {
      name: 'Dr. Amit Deshmukh, MD',
      specialty: 'Hematologist & Transfusion Medicine',
      hospital_name: 'Deenanath Mangeshkar Hospital',
      phone: '+91-98225-77889',
      email: 'dr.amit.deshmukh@dmh.org',
      city: 'Pune',
      qualification: 'MBBS, MD (Pathology & Transfusion)',
      experience_yrs: 10,
      avatar_url: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    // Mumbai
    {
      name: 'Dr. Cyrus Contractor, MD',
      specialty: 'Hematology & Bone Marrow Transplant',
      hospital_name: 'Tata Memorial Hospital',
      phone: '+91-98200-44551',
      email: 'dr.cyrus.c@tmh.gov.in',
      city: 'Mumbai',
      qualification: 'MBBS, MD, DM (Clinical Hematology)',
      experience_yrs: 18,
      avatar_url: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    {
      name: 'Dr. Meera Merchant, MS',
      specialty: 'General & Laparoscopic Surgeon',
      hospital_name: 'Lilavati Hospital & Research Centre',
      phone: '+91-98202-33445',
      email: 'dr.meera.m@lilavatihospital.com',
      city: 'Mumbai',
      qualification: 'MBBS, MS (General Surgery), FIAGES',
      experience_yrs: 14,
      avatar_url: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    {
      name: 'Dr. Farhan Shaikh, MD',
      specialty: 'Pediatrician & Child Hematologist',
      hospital_name: 'Kokilaben Dhirubhai Ambani Hospital',
      phone: '+91-98205-99881',
      email: 'dr.farhan.shaikh@kokilabenhospital.com',
      city: 'Mumbai',
      qualification: 'MBBS, MD (Pediatrics), Fellowship in Pediatric Hematology',
      experience_yrs: 9,
      avatar_url: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    // Delhi
    {
      name: 'Dr. Priya Nambiar, MD',
      specialty: 'Hematology & Transfusion Medicine',
      hospital_name: 'AIIMS New Delhi',
      phone: '+91-98111-44556',
      email: 'dr.priya.nambiar@aiims.edu',
      city: 'Delhi',
      qualification: 'MBBS, MD (Hematology), FACP',
      experience_yrs: 14,
      avatar_url: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    {
      name: 'Dr. Vikramaditya Sethi, DM',
      specialty: 'Interventional Cardiologist',
      hospital_name: 'Fortis Escorts Heart Institute',
      phone: '+91-98113-77880',
      email: 'dr.vsethi@fortishealthcare.com',
      city: 'Delhi',
      qualification: 'MBBS, MD, DM (Cardiology), FSCAI',
      experience_yrs: 17,
      avatar_url: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    {
      name: 'Dr. Sunita Aggarwal, MD',
      specialty: 'Dermatologist & Clinical Immunologist',
      hospital_name: 'Max Super Speciality Hospital',
      phone: '+91-98115-22334',
      email: 'dr.sunita.aggarwal@maxhealthcare.com',
      city: 'Delhi',
      qualification: 'MBBS, MD (Dermatology, Venereology & Leprosy)',
      experience_yrs: 11,
      avatar_url: 'https://images.unsplash.com/photo-1594824813572-850d53c7c8c3?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    // Bangalore
    {
      name: 'Dr. Arvind Narayanswamy, MS',
      specialty: 'Orthopedic & Trauma Specialist',
      hospital_name: 'Manipal Hospital Bengaluru',
      phone: '+91-98450-11229',
      email: 'dr.arvind.n@manipalhospitals.com',
      city: 'Bangalore',
      qualification: 'MBBS, MS (Orthopedics), MCh Ortho',
      experience_yrs: 15,
      avatar_url: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    {
      name: 'Dr. Deepa Ranganathan, MD',
      specialty: 'Endocrinologist & Diabetologist',
      hospital_name: 'Narayana Health City',
      phone: '+91-98453-66771',
      email: 'dr.deepa.r@narayanahealth.org',
      city: 'Bangalore',
      qualification: 'MBBS, MD (General Medicine), DM (Endocrinology)',
      experience_yrs: 13,
      avatar_url: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    {
      name: 'Dr. Karthik Subramaniam, DM',
      specialty: 'Medical Oncologist & Hematologist',
      hospital_name: 'Aster CMI Hospital',
      phone: '+91-98458-88992',
      email: 'dr.karthik.s@asterhospital.com',
      city: 'Bangalore',
      qualification: 'MBBS, MD, DM (Medical Oncology), ESMO Certified',
      experience_yrs: 12,
      avatar_url: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    // Hyderabad
    {
      name: 'Dr. Venkat Reddy, MD',
      specialty: 'Gastroenterologist & Hepatologist',
      hospital_name: 'Apollo Hospitals Jubilee Hills',
      phone: '+91-98480-22331',
      email: 'dr.venkat.reddy@apollohospitals.com',
      city: 'Hyderabad',
      qualification: 'MBBS, MD, DM (Gastroenterology)',
      experience_yrs: 19,
      avatar_url: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    {
      name: 'Dr. Shalini Prasad, MS',
      specialty: 'Obstetrics & Fetal Medicine Specialist',
      hospital_name: 'Yashoda Hospitals Secunderabad',
      phone: '+91-98483-55662',
      email: 'dr.shalini.prasad@yashodahospitals.com',
      city: 'Hyderabad',
      qualification: 'MBBS, MS (OBGYN), Fellowship in Fetal Medicine',
      experience_yrs: 10,
      avatar_url: 'https://images.unsplash.com/photo-1594824813572-850d53c7c8c3?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
    {
      name: 'Dr. Madhavan Rao, DM',
      specialty: 'Neurologist & Stroke Specialist',
      hospital_name: 'KIMS Hospitals Kondapur',
      phone: '+91-98488-77884',
      email: 'dr.madhavan.rao@kimshospitals.com',
      city: 'Hyderabad',
      qualification: 'MBBS, MD, DM (Neurology)',
      experience_yrs: 16,
      avatar_url: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
  ];

  const createdDoctors = [];
  for (const doc of doctorsData) {
    const created = await prisma.doctor.create({ data: doc });
    createdDoctors.push(created);
  }
  const doctor1 = createdDoctors[0]; // Dr. Rajesh Kulkarni (Pune)
  const doctor2 = createdDoctors[1]; // Dr. Ananya Joshi (Pune)

  // 3. Seed 10 Medicines
  console.log('💊 Seeding 10 Medicines...');
  const medicinesData = [
    {
      name: 'Paracetamol 500mg',
      description: 'Antipyretic and analgesic for fever reduction and mild to moderate pain relief.',
      price: 35.0,
      stock: 250,
      category: 'General',
      imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=300',
    },
    {
      name: 'ORS Electrolyte Solution (Oral Rehydration Salts)',
      description: 'WHO-formulated oral electrolytes for rapid rehydration and fluid balance restoration.',
      price: 25.0,
      stock: 300,
      category: 'Hydration',
      imageUrl: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&q=80&w=300',
    },
    {
      name: 'Vitamin D3 60,000 IU Capsules',
      description: 'High-potency Cholecalciferol supplement for bone density and immune modulation.',
      price: 180.0,
      stock: 120,
      category: 'Vitamins & Supplements',
      imageUrl: 'https://images.unsplash.com/photo-1550572017-ed200f545dec?auto=format&fit=crop&q=80&w=300',
    },
    {
      name: 'Cetirizine 10mg Tablets',
      description: 'Second-generation antihistamine for allergic rhinitis, urticaria, and histamine control.',
      price: 45.0,
      stock: 200,
      category: 'Allergy',
      imageUrl: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?auto=format&fit=crop&q=80&w=300',
    },
    {
      name: 'Iron & Folic Acid Tablets (Ferrous Ascorbate)',
      description: 'Essential hematinic supplement to support RBC synthesis and combat iron-deficiency anemia.',
      price: 140.0,
      stock: 180,
      category: 'Hematology',
      imageUrl: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?auto=format&fit=crop&q=80&w=300',
    },
    {
      name: 'Vitamin B-Complex with B12 & Zinc',
      description: 'Energy metabolism and nerve function booster supporting healthy cellular rejuvenation.',
      price: 110.0,
      stock: 150,
      category: 'Vitamins & Supplements',
      imageUrl: 'https://images.unsplash.com/photo-1577401239170-897942555fb3?auto=format&fit=crop&q=80&w=300',
    },
    {
      name: 'Amoxicillin & Potassium Clavulanate 625mg',
      description: 'Broad-spectrum antibiotic for bacterial respiratory, urinary, and skin infections.',
      price: 220.0,
      stock: 90,
      category: 'Antibiotics',
      imageUrl: 'https://images.unsplash.com/photo-1585435557343-3b092031a831?auto=format&fit=crop&q=80&w=300',
    },
    {
      name: 'Pantoprazole 40mg Gastro-Resistant',
      description: 'Proton pump inhibitor for hyperacidity, GERD, and gastric mucosal protection.',
      price: 95.0,
      stock: 220,
      category: 'Gastroenterology',
      imageUrl: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?auto=format&fit=crop&q=80&w=300',
    },
    {
      name: 'Azithromycin 500mg Tablets',
      description: 'Macrolide antibiotic indicated for upper and lower respiratory tract infections.',
      price: 165.0,
      stock: 110,
      category: 'Antibiotics',
      imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=300',
    },
    {
      name: 'Calcium Carbonate 500mg + Vitamin D3',
      description: 'Daily dietary mineral complex for osteo-articular strength and calcium homeostasis.',
      price: 125.0,
      stock: 160,
      category: 'Vitamins & Supplements',
      imageUrl: 'https://images.unsplash.com/photo-1550572017-ed200f545dec?auto=format&fit=crop&q=80&w=300',
    },
  ];

  const createdMedicines = [];
  for (const med of medicinesData) {
    const created = await prisma.medicine.create({ data: med });
    createdMedicines.push(created);
  }

  // 4. Seed 3 Blood Donation Camps in Pune
  console.log('🩸 Seeding 3 Blood Camps in Pune...');
  const campsData = [
    {
      name: 'Hadapsar Rotary Blood Donation & Health Drive',
      city: 'Pune',
      address: 'Magarpatta City Club House, Hadapsar, Pune - 411028',
      date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      time: '09:00 AM - 04:00 PM',
      organizer: 'Rotary Club of Pune & Sahyadri Blood Bank',
      contact: '+91 (020) 2689-1122',
    },
    {
      name: 'Shivaji Nagar Community Lifeline Blood Camp',
      city: 'Pune',
      address: 'Central Sports Ground, F.C. Road, Shivaji Nagar, Pune - 411005',
      date: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      time: '10:00 AM - 05:00 PM',
      organizer: 'Pune Red Cross Society & Sassoon General Hospital',
      contact: '+91 (020) 2553-4400',
    },
    {
      name: 'Kothrud Youth Voluntary Blood & Hemoglobin Screening',
      city: 'Pune',
      address: 'Yashwantrao Chavan Auditorium Complex, Kothrud, Pune - 411038',
      date: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
      time: '08:30 AM - 03:30 PM',
      organizer: 'Lions Club of Pune Kothrud & Deenanath Mangeshkar Blood Center',
      contact: '+91 (020) 2544-7788',
    },
  ];

  for (const camp of campsData) {
    await prisma.camp.create({ data: camp });
  }

  // 5. Seed Demo Patient User
  console.log('👤 Seeding Demo Patient User...');
  const passwordHash = await bcrypt.hash('UserPassword123!', 10);
  const demoPatient = await prisma.user.create({
    data: {
      name: 'Rohit Deshmukh',
      email: 'user@hemocare.org',
      password_hash: passwordHash,
      role: 'PATIENT',
      phone: '+91-98201-99887',
      blood_group: 'O_POS',
    },
  });

  await prisma.userProfile.create({
    data: {
      user_id: demoPatient.id,
      full_name: 'Rohit Deshmukh',
      dob: new Date('1994-06-15'),
      gender: 'Male',
      weight_kg: 72.5,
      height_cm: 176.0,
      bmi: 23.4,
      blood_group: 'O_POS',
      city: 'Pune',
      address: 'Flat 402, Green Meadows, Baner Road, Pune - 411045',
      emergency_contact: '+91-98201-11223 (Pooja Deshmukh - Spouse)',
      conditions: 'Mild seasonal allergies',
      allergies: 'Penicillin',
      preferred_doctor_id: doctor1.id,
    },
  });

  // 6. Seed Sample Medicine Order for Demo Patient
  console.log('📦 Seeding Sample Medicine Order...');
  const sampleItems = [
    {
      id: createdMedicines[0].id,
      name: createdMedicines[0].name,
      price: createdMedicines[0].price,
      quantity: 2,
      imageUrl: createdMedicines[0].imageUrl,
    },
    {
      id: createdMedicines[1].id,
      name: createdMedicines[1].name,
      price: createdMedicines[1].price,
      quantity: 3,
      imageUrl: createdMedicines[1].imageUrl,
    },
  ];

  await prisma.medicineOrder.create({
    data: {
      patientId: demoPatient.id,
      items: JSON.stringify(sampleItems),
      totalAmount: 35.0 * 2 + 25.0 * 3,
      status: 'Placed',
      deliveryAddress: 'Flat 402, Green Meadows, Baner Road, Pune - 411045',
    },
  });

  // 7. Seed Sample Consultation Meeting for Demo Patient
  console.log('📅 Seeding Sample Consultation Meeting...');
  await prisma.meeting.create({
    data: {
      patientId: demoPatient.id,
      doctorId: doctor1.id,
      scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      mode: 'VIDEO',
      status: 'SCHEDULED',
      notes: 'Follow-up consultation regarding iron deficiency hemogram report.',
      joinLink: `https://meet.hemocare.org/room/${doctor1.id.slice(0, 6)}-${Date.now().toString().slice(-6)}`,
    },
  });

  // 8. Seed Initial Notifications
  console.log('🔔 Seeding Sample Health Notifications...');
  await prisma.notification.create({
    data: {
      patientId: demoPatient.id,
      type: 'health_tip',
      title: 'Daily Wellness: Iron & Hemoglobin Boost',
      message: 'Pairing iron-rich foods (spinach, lentils, pomegranate) with Vitamin C (citrus fruits) improves iron absorption by up to 3x.',
    },
  });

  await prisma.notification.create({
    data: {
      patientId: demoPatient.id,
      type: 'camp_alert',
      title: 'Blood Camp in Pune: Hadapsar Rotary Blood Drive',
      message: 'A community blood donation camp is taking place at Magarpatta City Club House on Hadapsar, Pune in 2 days.',
    },
  });

  console.log('✅ Hemocare Management System database successfully seeded!');
}

main()
  .catch((e) => {
    console.error('❌ Error during database seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
