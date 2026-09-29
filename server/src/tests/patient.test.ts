/**
 * Patient Features Test Suite
 * Tests:
 * 1. Patient register / login
 * 2. Medicine order
 * 3. Meeting booking
 * 4. Camp list
 */

import prisma from '../config/db.js';
import bcrypt from 'bcryptjs';
import { generateToken } from '../utils/jwt.utils.js';
import { Role } from '../types/enums.js';

let testPatientId = '';
let testDoctorId = '';
let testMedicineId = '';

async function runPatientTests() {
  console.log('\n🧪 Starting Hemocare Patient Features Test Suite...\n');
  let passed = 0;
  let failed = 0;

  const test = async (name: string, fn: () => Promise<void>) => {
    try {
      await fn();
      console.log(`  ✅ PASS: ${name}`);
      passed++;
    } catch (err: any) {
      console.error(`  ❌ FAIL: ${name}`);
      console.error(`     Error: ${err.message}`);
      failed++;
    }
  };

  // Test 1: Doctor and Medicine Fixtures
  await test('Fixture Initialization: Doctor, Medicine, and Camp', async () => {
    const doc = await prisma.doctor.create({
      data: {
        name: 'Dr. Test Specialist, MD',
        specialty: 'Clinical Hematology',
        hospital_name: 'AIIMS Test Bay',
        phone: '+91-99999-11111',
        email: `dr.test.${Date.now()}@aiims.edu`,
      },
    });
    testDoctorId = doc.id;
    if (!testDoctorId) throw new Error('Failed to create doctor fixture');

    const med = await prisma.medicine.create({
      data: {
        name: 'Test Paracetamol 500mg',
        description: 'Pain relief & fever reduction',
        price: 40.0,
        stock: 100,
        category: 'General',
      },
    });
    testMedicineId = med.id;
    if (!testMedicineId) throw new Error('Failed to create medicine fixture');

    const camp = await prisma.camp.create({
      data: {
        name: 'Test Pune Blood Drive',
        city: 'Pune',
        address: 'Test Ground, Pune',
        date: new Date(Date.now() + 86400000),
        time: '10:00 AM - 04:00 PM',
        organizer: 'Red Cross Pune',
        contact: '+91-20-12345678',
      },
    });
    if (!camp.id) throw new Error('Failed to create camp fixture');
  });

  // Test 2: Patient Registration
  await test('Patient Registration & Profile Creation', async () => {
    const email = `patient.test.${Date.now()}@hemocare.org`;
    const passwordHash = await bcrypt.hash('SecurePass123!', 10);

    const user = await prisma.user.create({
      data: {
        name: 'Aarav Test Patient',
        email,
        password_hash: passwordHash,
        role: 'PATIENT',
        phone: '+91-98765-43210',
        blood_group: 'O_POS',
      },
    });

    const profile = await prisma.userProfile.create({
      data: {
        user_id: user.id,
        full_name: user.name,
        dob: new Date('1995-05-20'),
        gender: 'Male',
        weight_kg: 70,
        height_cm: 175,
        bmi: 22.9,
        blood_group: 'O_POS',
        city: 'Pune',
        address: '123 Test Street, Pune',
        preferred_doctor_id: testDoctorId,
      },
    });

    testPatientId = user.id;
    if (!user.id || !profile.id) throw new Error('User or profile was not created');
    if (profile.user_id !== user.id) throw new Error('Profile user_id mismatch');
    if (profile.bmi !== 22.9) throw new Error('Profile BMI mismatch');
  });

  // Test 3: Patient Login Authentication
  await test('Patient Login & Token Verification', async () => {
    const user = await prisma.user.findUnique({
      where: { id: testPatientId },
    });
    if (!user) throw new Error('User not found for login');

    const isMatch = await bcrypt.compare('SecurePass123!', user.password_hash);
    if (!isMatch) throw new Error('Password verification failed');

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: Role.PATIENT,
      name: user.name,
      blood_group: 'O_POS' as any,
    });
    if (!token) throw new Error('JWT token generation failed');
  });

  // Test 4: Medicine Order Placement & Verification
  await test('Medicine Order Creation & Tracking', async () => {
    const items = [
      { id: testMedicineId, name: 'Test Paracetamol 500mg', price: 40.0, quantity: 2 },
    ];
    const totalAmount = 80.0;
    const deliveryAddress = '123 Test Street, Pune - 411001';

    const order = await prisma.medicineOrder.create({
      data: {
        patientId: testPatientId,
        items: JSON.stringify(items),
        totalAmount,
        status: 'Placed',
        deliveryAddress,
      },
    });

    if (!order.id) throw new Error('Order creation failed');
    if (order.status !== 'Placed') throw new Error('Order initial status should be Placed');
    if (order.totalAmount !== 80.0) throw new Error('Order totalAmount mismatch');

    const fetchedOrders = await prisma.medicineOrder.findMany({
      where: { patientId: testPatientId },
    });
    if (fetchedOrders.length === 0) throw new Error('Failed to retrieve patient orders');
  });

  // Test 5: Doctor Consultation Booking
  await test('Doctor Consultation Meeting Booking', async () => {
    const scheduledAt = new Date(Date.now() + 3 * 86400000);
    const meeting = await prisma.meeting.create({
      data: {
        patientId: testPatientId,
        doctorId: testDoctorId,
        scheduledAt,
        mode: 'VIDEO',
        status: 'SCHEDULED',
        notes: 'Follow-up regarding test results',
        joinLink: `https://meet.hemocare.org/room/test-${Date.now()}`,
      },
      include: { doctor: true },
    });

    if (!meeting.id) throw new Error('Meeting booking failed');
    if (meeting.status !== 'SCHEDULED') throw new Error('Meeting status should be SCHEDULED');
    if (!meeting.doctor || meeting.doctor.name !== 'Dr. Test Specialist, MD') {
      throw new Error('Meeting doctor relation mismatch');
    }

    const patientMeetings = await prisma.meeting.findMany({
      where: { patientId: testPatientId },
      include: { doctor: true },
    });
    if (patientMeetings.length === 0) throw new Error('Failed to list patient meetings');
  });

  // Test 6: Blood Camps List & Filter by City
  await test('Blood Donation Camps Listing & Filtering by City', async () => {
    const puneCamps = await prisma.camp.findMany({
      where: { city: { contains: 'Pune' } },
    });

    if (puneCamps.length === 0) throw new Error('No camps returned for city Pune');
    if (!puneCamps[0].organizer) throw new Error('Camp organizer missing');
    if (!puneCamps[0].contact) throw new Error('Camp contact missing');
  });

  console.log(`\n========================================`);
  console.log(`Results: ${passed} passed, ${failed} failed`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runPatientTests().catch((e) => {
  console.error('Fatal test error:', e);
  process.exit(1);
});
