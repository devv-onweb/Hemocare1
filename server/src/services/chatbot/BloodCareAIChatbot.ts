/**
 * BloodCareAIChatbot.ts
 * Hemocare Management System - Intelligent Patient Health Assistant & Clinical Guide
 *
 * Provides contextual health tips, explains lab biomarkers, assists with doctor consultations,
 * medicine catalog inquiries, and blood donation camps.
 */

import prisma from '../../config/db.js';
import { Role } from '../../types/enums.js';

export interface ChatbotMessageInput {
  message: string;
  userId: string;
  role?: Role;
  patientId?: string;
  hospitalId?: string;
  requestId?: string;
}

export interface ChatbotResponse {
  reply: string;
  suggestions: string[];
  safe: boolean;
  intent: string;
  data?: any;
  emergencyRedirect?: boolean;
}

export class BloodCareAIChatbot {
  /**
   * Main entry point to process incoming user messages
   */
  public static async processMessage(input: ChatbotMessageInput): Promise<ChatbotResponse> {
    const rawMsg = (input.message || '').trim();
    const lowerMsg = rawMsg.toLowerCase();
    const userId = input.userId || input.patientId || 'anonymous';
    const effectivePatientId = input.patientId || input.userId;

    // Safety check 1: Empty query
    if (!rawMsg) {
      return {
        reply: 'Hello! I am your AI Health Assistant at Hemocare Management System. How can I assist you with your health, lab reports, doctor meetings, or medicines today?',
        suggestions: [
          'Explain my last report',
          'What should I eat for low hemoglobin?',
          'When is my next doctor meeting?',
          'Check upcoming blood donation camps',
        ],
        safe: true,
        intent: 'GREETING',
      };
    }

    // Safety check 2: Emergency Medical Symptoms Check
    if (this.isEmergencyMedicalQuery(lowerMsg)) {
      return {
        reply: '🚨 EMERGENCY MEDICAL ALERT: If you or someone near you is experiencing an acute medical emergency (such as severe trauma, chest pain, stroke symptoms, or severe bleeding), please CALL YOUR LOCAL EMERGENCY SERVICES IMMEDIATELY (108 / 112) or proceed to the nearest Emergency Hospital Room.\n\nOur system allows you to consult verified specialists or reach out to emergency trauma contacts.',
        suggestions: ['Contact Preferred Doctor', 'View Specialist Doctors', 'Call National Helpline: 108'],
        safe: true,
        emergencyRedirect: true,
        intent: 'EMERGENCY_MEDICAL_ALERT',
      };
    }

    // Process patient contextual queries
    return await this.handlePatientHealthAssistant(rawMsg, effectivePatientId);
  }

  /**
   * Handle contextual queries for patients (Reports, BMI, Meetings, Medicines, Camps)
   */
  public static async handlePatientHealthAssistant(rawMsg: string, patientId: string): Promise<ChatbotResponse> {
    const lower = rawMsg.toLowerCase();

    // 1. Check user profile
    const user = await prisma.user.findUnique({
      where: { id: patientId },
      include: {
        profile: {
          include: {
            preferred_doctor: true,
          },
        },
      },
    });

    // 2. Intent: Lab Reports / CBC Analysis
    if (
      lower.includes('report') ||
      lower.includes('test') ||
      lower.includes('cbc') ||
      lower.includes('hemoglobin') ||
      lower.includes('anemia') ||
      lower.includes('platelet')
    ) {
      const reports = await prisma.report.findMany({
        where: { user_id: patientId },
        orderBy: { created_at: 'desc' },
        take: 3,
      });

      if (reports.length > 0) {
        const latest = reports[0];
        let reply = `📊 **Latest Report: ${latest.file_name}**\n\n`;
        if (latest.summary) {
          reply += `**Clinical Summary:** ${latest.summary}\n\n`;
        }
        if (latest.is_flagged) {
          reply += `⚠️ **Risk Flags:** Biomarkers flagged for clinical review. Suggested Step: ${latest.suggested_step || 'Consult your preferred doctor.'}\n\n`;
        } else {
          reply += `✅ All analyzed biomarkers are within standard reference ranges.\n\n`;
        }
        reply += `Tip: A diet rich in non-heme iron (spinach, beetroot, lentils) paired with Vitamin C (citrus) helps maintain optimal hemoglobin.`;

        return {
          reply,
          suggestions: ['Book Doctor Consultation', 'View Full Reports', 'Diet Tips for Hemoglobin'],
          safe: true,
          intent: 'PATIENT_REPORTS',
          data: { report: latest },
        };
      }

      return {
        reply: `You don't have any uploaded pathology reports yet. You can upload a CBC, lipid, or metabolic test in the **Reports** section for instant AI biomarker interpretation!`,
        suggestions: ['Upload a Report', 'Recommended Lab Tests', 'Nutritional Advice'],
        safe: true,
        intent: 'PATIENT_REPORTS_EMPTY',
      };
    }

    // 3. Intent: Doctor Meetings / Appointments
    if (
      lower.includes('meeting') ||
      lower.includes('appointment') ||
      lower.includes('doctor') ||
      lower.includes('consultation')
    ) {
      const meetings = await prisma.meeting.findMany({
        where: { patientId },
        include: { doctor: true },
        orderBy: { scheduledAt: 'asc' },
      });

      const upcoming = meetings.filter((m) => new Date(m.scheduledAt).getTime() > Date.now());

      if (upcoming.length > 0) {
        const nextMeeting = upcoming[0];
        const formattedDate = new Date(nextMeeting.scheduledAt).toLocaleString();
        return {
          reply: `🗓️ **Upcoming Consultation:**\n\nYou have a **${nextMeeting.mode} consultation** scheduled with **${nextMeeting.doctor.name}** (${nextMeeting.doctor.specialty}) on **${formattedDate}**.\n\nStatus: ${nextMeeting.status}\nJoin Link: ${nextMeeting.joinLink || 'Will be shared before start.'}`,
          suggestions: ['View All Meetings', 'Message Doctor', 'Book New Meeting'],
          safe: true,
          intent: 'PATIENT_MEETINGS',
          data: { meeting: nextMeeting },
        };
      }

      const preferredDoc = user?.profile?.preferred_doctor;
      return {
        reply: `You have no upcoming doctor appointments scheduled.${
          preferredDoc
            ? ` Your preferred doctor is **${preferredDoc.name}** (${preferredDoc.specialty} at ${preferredDoc.hospital_name}). Would you like to book a meeting?`
            : ' You can browse our board-certified doctors in the Doctors directory and book an appointment!'
        }`,
        suggestions: ['Book Doctor Meeting', 'View Doctors Directory', 'Set Preferred Doctor'],
        safe: true,
        intent: 'PATIENT_MEETINGS_EMPTY',
      };
    }

    // 4. Intent: Medicines & Pharmacy Orders
    if (
      lower.includes('medicine') ||
      lower.includes('order') ||
      lower.includes('tablet') ||
      lower.includes('pharmacy') ||
      lower.includes('paracetamol') ||
      lower.includes('vitamin')
    ) {
      const orders = await prisma.medicineOrder.findMany({
        where: { patientId },
        orderBy: { createdAt: 'desc' },
        take: 1,
      });

      if (orders.length > 0) {
        const latestOrder = orders[0];
        let itemsCount = 1;
        try {
          const items = JSON.parse(latestOrder.items);
          itemsCount = items.length;
        } catch {}

        return {
          reply: `💊 **Recent Medicine Order:**\n\nOrder ID: \`${latestOrder.id.slice(0, 8)}\`\nStatus: **${latestOrder.status}**\nTotal: ₹${latestOrder.totalAmount.toFixed(2)} (${itemsCount} item(s))\nDelivery Address: ${latestOrder.deliveryAddress}\n\nYou can order more essential medicines directly from the **Medicines** catalog.`,
          suggestions: ['Track Orders', 'Order Medicines', 'Explore Vitamin Supplements'],
          safe: true,
          intent: 'PATIENT_MEDICINES',
          data: { order: latestOrder },
        };
      }

      return {
        reply: 'We offer home delivery of certified medicines including Paracetamol, ORS Electrolytes, Vitamin D3, Iron & Folic Acid, and Cetirizine. Check the **Medicines** section to browse and place an order.',
        suggestions: ['Browse Medicines', 'Order Iron Tablets', 'Order ORS Electrolytes'],
        safe: true,
        intent: 'PATIENT_MEDICINES_CATALOG',
      };
    }

    // 5. Intent: Blood Donation Camps
    if (lower.includes('camp') || lower.includes('donation') || lower.includes('drive') || lower.includes('pune')) {
      const camps = await prisma.camp.findMany({
        orderBy: { date: 'asc' },
        take: 3,
      });

      if (camps.length > 0) {
        let reply = `🩸 **Upcoming Blood Donation Camps:**\n\n`;
        camps.forEach((c, idx) => {
          reply += `${idx + 1}. **${c.name}**\n   📍 ${c.address}\n   📅 ${new Date(c.date).toLocaleDateString()} (${c.time})\n   📞 Contact: ${c.contact}\n\n`;
        });
        reply += `Participating in voluntary donation saves lives and supports regional emergency reserves.`;

        return {
          reply,
          suggestions: ['View All Camps', 'Donation Health Tips', 'Find Pune Camps'],
          safe: true,
          intent: 'PATIENT_CAMPS',
          data: { camps },
        };
      }

      return {
        reply: 'No camps currently scheduled in your immediate area. Please check back shortly as regional drives are updated weekly.',
        suggestions: ['Explore Camps', 'Donation Tips'],
        safe: true,
        intent: 'PATIENT_CAMPS_EMPTY',
      };
    }

    // 6. Intent: BMI & Vitals
    if (lower.includes('bmi') || lower.includes('weight') || lower.includes('height') || lower.includes('vital')) {
      const p = user?.profile;
      if (p?.bmi) {
        let status = 'Normal Weight';
        if (p.bmi < 18.5) status = 'Underweight';
        else if (p.bmi >= 25 && p.bmi < 30) status = 'Overweight';
        else if (p.bmi >= 30) status = 'Obese';

        return {
          reply: `⚖️ **Your Health Profile Vitals:**\n\n- **BMI:** ${p.bmi} kg/m² (${status})\n- **Weight:** ${p.weight_kg || '--'} kg\n- **Height:** ${p.height_cm || '--'} cm\n- **Blood Group:** ${p.blood_group || user?.blood_group || 'O+'}\n\nMaintaining a BMI between 18.5 and 24.9 supports cardiovascular fitness and steady metabolic indices.`,
          suggestions: ['Update Profile Vitals', 'Nutrition Advice', 'Book Doctor Consultation'],
          safe: true,
          intent: 'PATIENT_VITALS',
        };
      }

      return {
        reply: 'You have not set your weight and height measurements yet. Update your details under **My Health Profile** to auto-calculate your Body Mass Index (BMI)!',
        suggestions: ['Go to Profile', 'Diet Advice'],
        safe: true,
        intent: 'PATIENT_VITALS_EMPTY',
      };
    }

    // Default friendly response
    return {
      reply: `Hello ${user?.name || 'Patient'}! I can help you with:\n\n1. **Lab Reports** - AI analysis of your CBC & blood tests\n2. **Doctors** - Check schedules or book consultations\n3. **Medicines** - Browse essential pharmacy catalog & track orders\n4. **Blood Camps** - Upcoming community blood drives in your area\n5. **Health Vitals** - BMI calculation and daily nutrition advice\n\nWhat would you like to explore?`,
      suggestions: [
        'Explain my lab report',
        'Book doctor appointment',
        'Order essential medicines',
        'Find upcoming blood camps',
      ],
      safe: true,
      intent: 'GENERAL_ASSISTANCE',
    };
  }

  private static isEmergencyMedicalQuery(lowerMsg: string): boolean {
    const emergencyTerms = [
      'severe bleeding',
      'unconscious',
      'heart attack',
      'chest pain',
      'cannot breathe',
      'stroke',
      'heavy blood loss',
      'hemorrhage',
      'anaphylaxis',
      'seizure',
      'gushing blood',
      'emergency ambulance',
    ];
    return emergencyTerms.some((term) => lowerMsg.includes(term));
  }
}

export default BloodCareAIChatbot;
