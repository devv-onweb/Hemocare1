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

  // 2. Seed 2 Doctors
  console.log('👨‍⚕️ Seeding Doctors...');
  const doctor1 = await prisma.doctor.create({
    data: {
      name: 'Dr. Priya Nambiar, MD',
      specialty: 'Hematology & Transfusion Medicine',
      hospital_name: 'AIIMS New Delhi',
      phone: '+91-98111-44556',
      email: 'dr.priya.nambiar@aiims.edu',
      qualification: 'MBBS, MD (Hematology), FACP',
      experience_yrs: 14,
      avatar_url: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
  });

  const doctor2 = await prisma.doctor.create({
    data: {
      name: 'Dr. Rajesh Kulkarni, MS',
      specialty: 'Trauma & Critical Care Surgery',
      hospital_name: 'Pune General Hospital',
      phone: '+91-98222-66778',
      email: 'dr.rkulkarni@punegeneral.org',
      qualification: 'MBBS, MS (General & Trauma Surgery)',
      experience_yrs: 16,
      avatar_url: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300',
      is_available: true,
    },
  });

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
      address: 'Modern College Ground, F.C. Road, Shivaji Nagar, Pune - 411005',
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
