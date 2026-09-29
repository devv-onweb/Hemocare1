/**
 * BloodCareAIChatbot.test.ts
 * Unit tests for Hemocare AI Health Assistant Chatbot
 */

import { BloodCareAIChatbot } from '../services/chatbot/BloodCareAIChatbot.js';
import prisma from '../config/db.js';
import { Role } from '../types/enums.js';

async function runChatbotTests() {
  console.log('\n🤖 Running BloodCare AI Chatbot Tests...\n');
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

  // Create a mock user
  const mockUser = await prisma.user.create({
    data: {
      name: 'Pooja Sharma',
      email: `pooja.bot.${Date.now()}@hemocare.org`,
      password_hash: 'hash123',
      role: 'PATIENT',
      blood_group: 'B_POS',
    },
  });

  await prisma.userProfile.create({
    data: {
      user_id: mockUser.id,
      full_name: mockUser.name,
      bmi: 21.8,
      weight_kg: 58,
      height_cm: 163,
      blood_group: 'B_POS',
      city: 'Pune',
    },
  });

  // Test 1: Empty Query Greeting
  await test('Empty Query returns default greeting', async () => {
    const res = await BloodCareAIChatbot.processMessage({
      message: '',
      userId: mockUser.id,
      patientId: mockUser.id,
    });
    if (!res.safe || res.intent !== 'GREETING') {
      throw new Error(`Expected GREETING intent, got ${res.intent}`);
    }
    if (!res.reply.includes('Hemocare')) {
      throw new Error('Greeting does not mention Hemocare');
    }
  });

  // Test 2: Emergency Alert Redirect
  await test('Emergency medical symptoms trigger emergency alert', async () => {
    const res = await BloodCareAIChatbot.processMessage({
      message: 'Help, patient has severe bleeding from a wound and chest pain',
      userId: mockUser.id,
      patientId: mockUser.id,
    });
    if (!res.emergencyRedirect || res.intent !== 'EMERGENCY_MEDICAL_ALERT') {
      throw new Error('Expected emergency redirect for severe trauma keywords');
    }
  });

  // Test 3: Lab Reports Inquiry
  await test('Reports inquiry returns structured report guidance', async () => {
    const res = await BloodCareAIChatbot.processMessage({
      message: 'Can you check my hemoglobin test report and anemia?',
      userId: mockUser.id,
      patientId: mockUser.id,
    });
    if (res.intent !== 'PATIENT_REPORTS' && res.intent !== 'PATIENT_REPORTS_EMPTY') {
      throw new Error(`Unexpected intent: ${res.intent}`);
    }
    if (!res.reply) throw new Error('Reply should not be empty');
  });

  // Test 4: BMI & Health Vitals
  await test('BMI inquiry returns user profile calculations', async () => {
    const res = await BloodCareAIChatbot.processMessage({
      message: 'What is my current BMI score and weight?',
      userId: mockUser.id,
      patientId: mockUser.id,
    });
    if (res.intent !== 'PATIENT_VITALS') {
      throw new Error(`Expected PATIENT_VITALS, got ${res.intent}`);
    }
    if (!res.reply.includes('21.8')) {
      throw new Error('BMI value 21.8 missing from response');
    }
  });

  // Test 5: Medicine Pharmacy Inquiry
  await test('Medicine inquiry returns pharmacy suggestions', async () => {
    const res = await BloodCareAIChatbot.processMessage({
      message: 'How can I order medicines like Paracetamol or ORS?',
      userId: mockUser.id,
      patientId: mockUser.id,
    });
    if (res.intent !== 'PATIENT_MEDICINES' && res.intent !== 'PATIENT_MEDICINES_CATALOG') {
      throw new Error(`Unexpected intent: ${res.intent}`);
    }
  });

  // Test 6: Blood Camps Inquiry
  await test('Camps inquiry returns upcoming blood donation drives', async () => {
    const res = await BloodCareAIChatbot.processMessage({
      message: 'Are there any upcoming blood donation camps in Pune?',
      userId: mockUser.id,
      patientId: mockUser.id,
    });
    if (res.intent !== 'PATIENT_CAMPS' && res.intent !== 'PATIENT_CAMPS_EMPTY') {
      throw new Error(`Unexpected intent: ${res.intent}`);
    }
  });

  console.log(`\n========================================`);
  console.log(`Results: ${passed} passed, ${failed} failed`);
  console.log(`========================================\n`);

  if (failed > 0) process.exit(1);
}

runChatbotTests().catch((e) => {
  console.error('Fatal chatbot test error:', e);
  process.exit(1);
});
