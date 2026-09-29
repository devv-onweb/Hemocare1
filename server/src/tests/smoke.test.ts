/**
 * Hemocare Management System - Comprehensive Smoke Test Suite
 * Tests all 14 end-to-end steps against live HTTP server routes.
 */

import http from 'http';
import app from '../index.js';

interface StepResult {
  step: number;
  name: string;
  passed: boolean;
  notes: string;
}

const results: StepResult[] = [];

function record(step: number, name: string, passed: boolean, notes: string) {
  results.push({ step, name, passed, notes });
  const statusTag = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`[Step ${step.toString().padStart(2, '0')}] ${statusTag}: ${name} - ${notes}`);
}

async function runSmokeTests() {
  console.log('=====================================================');
  console.log('🚀 HEMOCARE MANAGEMENT SYSTEM - SMOKE TEST SUITE');
  console.log('=====================================================\n');

  // Start a local test server instance on random free port
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address() as any;
  const port = address.port;
  const baseUrl = `http://127.0.0.1:${port}`;

  let token = '';
  let patientId = '';
  let notificationId = '';

  const uniqueId = Date.now();
  const testPatient = {
    name: `Test Patient ${uniqueId}`,
    fullName: `Test Patient ${uniqueId}`,
    email: `patient_${uniqueId}@example.com`,
    password: 'PatientPassword123!',
    phone: '+91-98765-43210',
    bloodGroup: 'O_POS',
    blood_group: 'O_POS',
    gender: 'FEMALE',
    dob: '1996-05-12T00:00:00.000Z',
    weightKg: 64.5,
    weight_kg: 64.5,
    heightCm: 168.0,
    height_cm: 168.0,
    city: 'Pune',
    address: 'Flat 304, Lotus Residency, Baner, Pune - 411045',
    emergencyContact: '+91-98765-11223',
    emergency_contact: '+91-98765-11223',
    conditions: 'None',
    allergies: 'Penicillin, Dust',
  };

  try {
    // -------------------------------------------------------------
    // Step 1: Register a fresh patient with all fields
    // -------------------------------------------------------------
    try {
      const regRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testPatient),
      });
      const regData = await regRes.json() as any;
      if (regRes.ok && regData.success && (regData.token || regData.user)) {
        if (regData.token) token = regData.token;
        if (regData.user?.id) patientId = regData.user.id;
        record(1, 'Patient Registration', true, `Status ${regRes.status}, User ID: ${patientId || regData.user?.id}`);
      } else {
        record(1, 'Patient Registration', false, `Status ${regRes.status}, Error: ${regData.message || 'Failed'}`);
      }
    } catch (err: any) {
      record(1, 'Patient Registration', false, `Exception: ${err.message}`);
    }

    // -------------------------------------------------------------
    // Step 2: Login and capture JWT
    // -------------------------------------------------------------
    try {
      const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testPatient.email,
          password: testPatient.password,
        }),
      });
      const loginData = await loginRes.json() as any;
      if (loginRes.ok && loginData.success && loginData.token) {
        token = loginData.token;
        if (loginData.user?.id) patientId = loginData.user.id;
        record(2, 'Patient Login & JWT Capture', true, `JWT captured (${token.slice(0, 16)}...)`);
      } else {
        record(2, 'Patient Login & JWT Capture', false, `Status ${loginRes.status}, Error: ${loginData.message || 'Login failed'}`);
      }
    } catch (err: any) {
      record(2, 'Patient Login & JWT Capture', false, `Exception: ${err.message}`);
    }

    const authHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    };

    // -------------------------------------------------------------
    // Step 3: GET /api/patient/profile -> assert every registration field is present
    // -------------------------------------------------------------
    try {
      const profRes = await fetch(`${baseUrl}/api/patient/profile`, {
        method: 'GET',
        headers: authHeaders,
      });
      const profData = await profRes.json() as any;
      const user = profData.user || {};
      const profile = user.profile || profData.profile || {};

      const hasName = user.name === testPatient.name || profile.full_name === testPatient.name || profile.fullName === testPatient.name;
      const hasEmail = user.email === testPatient.email;
      const hasBlood = user.blood_group === 'O_POS' || profile.blood_group === 'O_POS' || profile.bloodGroup === 'O_POS';
      const hasGender = profile.gender === testPatient.gender;
      const hasCity = profile.city === testPatient.city;
      const hasAddress = profile.address === testPatient.address;
      const hasAllergies = profile.allergies === testPatient.allergies;
      const hasEmergency = profile.emergency_contact === testPatient.emergencyContact || profile.emergencyContact === testPatient.emergencyContact;
      const hasWeight = profile.weight_kg === testPatient.weightKg || profile.weightKg === testPatient.weightKg;
      const hasHeight = profile.height_cm === testPatient.heightCm || profile.heightCm === testPatient.heightCm;

      const allPresent = profRes.ok && hasName && hasEmail && hasBlood && hasGender && hasCity && hasAddress && hasAllergies && hasEmergency && hasWeight && hasHeight;

      if (allPresent) {
        record(3, 'GET /api/patient/profile verification', true, `All profile fields verified (BMI: ${profile.bmi || 'computed'}, City: ${profile.city})`);
      } else {
        record(3, 'GET /api/patient/profile verification', false, `Status ${profRes.status}, Missing fields in response: ${JSON.stringify(profData)}`);
      }
    } catch (err: any) {
      record(3, 'GET /api/patient/profile verification', false, `Exception: ${err.message}`);
    }

    // -------------------------------------------------------------
    // Step 4: POST /api/patient/reports (mock file / text) -> asserts 200 + aiSummary OR graceful fallback
    // -------------------------------------------------------------
    try {
      const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
      const fileContent = 'COMPLETE BLOOD COUNT (CBC)\nHemoglobin: 14.2 g/dL (Normal: 13.0 - 17.0)\nPlatelets: 260,000 /uL (Normal: 150k - 450k)\nWBC Count: 7,200 /uL (Normal: 4k - 11k)';
      const body = 
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="file"; filename="CBC_March_Report.txt"\r\n` +
        `Content-Type: text/plain\r\n\r\n` +
        `${fileContent}\r\n` +
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="title"\r\n\r\n` +
        `CBC March Diagnostic Report\r\n` +
        `--${boundary}--\r\n`;

      const uploadRes = await fetch(`${baseUrl}/api/patient/reports`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
        },
        body: body,
      });

      const uploadData = await uploadRes.json() as any;
      const hasSummary = uploadData.aiSummary || uploadData.report?.summary || uploadData.report?.aiSummary || uploadData.message;

      if (uploadRes.ok && uploadData.success && hasSummary) {
        record(4, 'POST /api/patient/reports upload & AI analysis', true, `Summary: "${(uploadData.aiSummary || uploadData.report?.summary || '').slice(0, 60)}..."`);
      } else {
        record(4, 'POST /api/patient/reports upload & AI analysis', false, `Status ${uploadRes.status}, Response: ${JSON.stringify(uploadData)}`);
      }
    } catch (err: any) {
      record(4, 'POST /api/patient/reports upload & AI analysis', false, `Exception: ${err.message}`);
    }

    // -------------------------------------------------------------
    // Step 5: GET /api/patient/reports -> asserts report present
    // -------------------------------------------------------------
    try {
      const getReportsRes = await fetch(`${baseUrl}/api/patient/reports`, {
        method: 'GET',
        headers: authHeaders,
      });
      const getReportsData = await getReportsRes.json() as any;
      const reports = getReportsData.reports || [];
      if (getReportsRes.ok && Array.isArray(reports) && reports.length > 0) {
        record(5, 'GET /api/patient/reports list', true, `Retrieved ${reports.length} report(s). Latest: "${reports[0].file_name}"`);
      } else {
        record(5, 'GET /api/patient/reports list', false, `Status ${getReportsRes.status}, Expected non-empty reports array`);
      }
    } catch (err: any) {
      record(5, 'GET /api/patient/reports list', false, `Exception: ${err.message}`);
    }

    // -------------------------------------------------------------
    // Step 6: POST /api/patient/chatbot -> asserts non-empty reply
    // -------------------------------------------------------------
    try {
      const chatRes = await fetch(`${baseUrl}/api/patient/chatbot`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          message: 'What foods help improve low hemoglobin and red blood cells?',
        }),
      });
      const chatData = await chatRes.json() as any;
      if (chatRes.ok && chatData.success && chatData.reply && chatData.reply.trim().length > 0) {
        record(6, 'POST /api/patient/chatbot assistant', true, `Reply: "${chatData.reply.slice(0, 65)}..."`);
      } else {
        record(6, 'POST /api/patient/chatbot assistant', false, `Status ${chatRes.status}, Response: ${JSON.stringify(chatData)}`);
      }
    } catch (err: any) {
      record(6, 'POST /api/patient/chatbot assistant', false, `Exception: ${err.message}`);
    }

    // -------------------------------------------------------------
    // Step 7: GET /api/patient/medicines -> asserts list
    // -------------------------------------------------------------
    let medicineList: any[] = [];
    try {
      const medRes = await fetch(`${baseUrl}/api/patient/medicines`, {
        method: 'GET',
      });
      const medData = await medRes.json() as any;
      medicineList = medData.medicines || [];
      if (medRes.ok && Array.isArray(medicineList) && medicineList.length > 0) {
        record(7, 'GET /api/patient/medicines catalog', true, `Catalog contains ${medicineList.length} medicine items`);
      } else {
        record(7, 'GET /api/patient/medicines catalog', false, `Status ${medRes.status}, Expected medicine array`);
      }
    } catch (err: any) {
      record(7, 'GET /api/patient/medicines catalog', false, `Exception: ${err.message}`);
    }

    // -------------------------------------------------------------
    // Step 8: POST /api/patient/medicines/order -> asserts order placed
    // -------------------------------------------------------------
    try {
      const orderItem = medicineList.length > 0
        ? { id: medicineList[0].id, name: medicineList[0].name, price: medicineList[0].price, quantity: 2 }
        : { id: 'med-01', name: 'Paracetamol 500mg', price: 35.0, quantity: 2 };

      const orderRes = await fetch(`${baseUrl}/api/patient/medicines/order`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          items: [orderItem],
          totalAmount: orderItem.price * 2,
          deliveryAddress: testPatient.address,
        }),
      });
      const orderData = await orderRes.json() as any;
      if (orderRes.ok && orderData.success && orderData.order) {
        record(8, 'POST /api/patient/medicines/order', true, `Order created ID: ${orderData.order.id}, Status: ${orderData.order.status}`);
      } else {
        record(8, 'POST /api/patient/medicines/order', false, `Status ${orderRes.status}, Error: ${orderData.message || 'Failed'}`);
      }
    } catch (err: any) {
      record(8, 'POST /api/patient/medicines/order', false, `Exception: ${err.message}`);
    }

    // -------------------------------------------------------------
    // Step 9: GET /api/patient/orders -> asserts order present
    // -------------------------------------------------------------
    try {
      const getOrdersRes = await fetch(`${baseUrl}/api/patient/orders`, {
        method: 'GET',
        headers: authHeaders,
      });
      const getOrdersData = await getOrdersRes.json() as any;
      const orders = getOrdersData.orders || [];
      if (getOrdersRes.ok && Array.isArray(orders) && orders.length > 0) {
        record(9, 'GET /api/patient/orders list', true, `Retrieved ${orders.length} order(s). Status: ${orders[0].status}`);
      } else {
        record(9, 'GET /api/patient/orders list', false, `Status ${getOrdersRes.status}, Expected non-empty orders array`);
      }
    } catch (err: any) {
      record(9, 'GET /api/patient/orders list', false, `Exception: ${err.message}`);
    }

    // -------------------------------------------------------------
    // Step 10: POST /api/patient/meetings -> asserts meeting created
    // -------------------------------------------------------------
    try {
      const docRes = await fetch(`${baseUrl}/api/patient/doctors`, {
        method: 'GET',
        headers: authHeaders,
      });
      const docData = await docRes.json() as any;
      const doctors = docData.doctors || [];
      const doctorId = doctors.length > 0 ? doctors[0].id : 'doc-priya-01';

      const meetingRes = await fetch(`${baseUrl}/api/patient/meetings`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          doctorId,
          scheduledAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
          mode: 'VIDEO',
          notes: 'Routine health & CBC parameters check-in.',
        }),
      });
      const meetingData = await meetingRes.json() as any;
      if (meetingRes.ok && meetingData.success && meetingData.meeting) {
        record(10, 'POST /api/patient/meetings consultation', true, `Booked meeting ID: ${meetingData.meeting.id}, JoinLink: ${meetingData.meeting.joinLink}`);
      } else {
        record(10, 'POST /api/patient/meetings consultation', false, `Status ${meetingRes.status}, Error: ${meetingData.message || 'Failed'}`);
      }
    } catch (err: any) {
      record(10, 'POST /api/patient/meetings consultation', false, `Exception: ${err.message}`);
    }

    // -------------------------------------------------------------
    // Step 11: GET /api/patient/camps -> asserts 200
    // -------------------------------------------------------------
    try {
      const campsRes = await fetch(`${baseUrl}/api/patient/camps`, {
        method: 'GET',
      });
      const campsData = await campsRes.json() as any;
      const camps = campsData.camps || [];
      if (campsRes.ok && campsData.success && Array.isArray(camps)) {
        record(11, 'GET /api/patient/camps list', true, `Retrieved ${camps.length} blood camp(s) (Status 200)`);
      } else {
        record(11, 'GET /api/patient/camps list', false, `Status ${campsRes.status}, Expected 200 status and camps array`);
      }
    } catch (err: any) {
      record(11, 'GET /api/patient/camps list', false, `Exception: ${err.message}`);
    }

    // -------------------------------------------------------------
    // Step 12: GET /api/patient/notifications -> asserts 200
    // -------------------------------------------------------------
    try {
      const notifRes = await fetch(`${baseUrl}/api/patient/notifications`, {
        method: 'GET',
        headers: authHeaders,
      });
      const notifData = await notifRes.json() as any;
      const notifs = notifData.notifications || [];
      if (notifs.length > 0) {
        notificationId = notifs[0].id;
      }
      if (notifRes.ok && notifData.success && Array.isArray(notifs)) {
        record(12, 'GET /api/patient/notifications list', true, `Retrieved ${notifs.length} notification(s), Unread: ${notifData.unreadCount}`);
      } else {
        record(12, 'GET /api/patient/notifications list', false, `Status ${notifRes.status}, Expected 200 status and notifications array`);
      }
    } catch (err: any) {
      record(12, 'GET /api/patient/notifications list', false, `Exception: ${err.message}`);
    }

    // -------------------------------------------------------------
    // Step 13: PUT /api/patient/notifications/:id/read -> asserts read
    // -------------------------------------------------------------
    try {
      if (!notificationId) {
        // Trigger a fresh health tip to get a notification ID
        const tipRes = await fetch(`${baseUrl}/api/patient/notifications/tip`, {
          method: 'POST',
          headers: authHeaders,
        });
        const tipData = await tipRes.json() as any;
        if (tipData.notification?.id) {
          notificationId = tipData.notification.id;
        }
      }

      const readRes = await fetch(`${baseUrl}/api/patient/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: authHeaders,
      });
      const readData = await readRes.json() as any;
      if (readRes.ok && readData.success) {
        record(13, 'PUT /api/patient/notifications/:id/read', true, `Notification ${notificationId} marked as read`);
      } else {
        record(13, 'PUT /api/patient/notifications/:id/read', false, `Status ${readRes.status}, Response: ${JSON.stringify(readData)}`);
      }
    } catch (err: any) {
      record(13, 'PUT /api/patient/notifications/:id/read', false, `Exception: ${err.message}`);
    }

    // -------------------------------------------------------------
    // Step 14: Summary Printout
    // -------------------------------------------------------------
    console.log('\n=====================================================');
    console.log('📊 SMOKE TEST SUITE RESULTS SUMMARY');
    console.log('=====================================================');
    console.table(results.map(r => ({
      '#': r.step,
      'Test Suite Step': r.name,
      'Status': r.passed ? 'PASS' : 'FAIL',
      'Details': r.notes,
    })));

    const allPassed = results.every(r => r.passed);
    if (allPassed) {
      console.log('\n🎉 ALL 13 SMOKE TEST SUITE STEPS PASSED PERFECTLY!\n');
    } else {
      console.error('\n❌ SOME SMOKE TEST STEPS FAILED. Check details above.\n');
    }
    server.close();
    process.exit(allPassed ? 0 : 1);
  } finally {
    server.close();
  }
}

runSmokeTests().catch((err) => {
  console.error('Fatal error running smoke tests:', err);
  process.exit(1);
});
