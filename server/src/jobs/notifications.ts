import cron from 'node-cron';
import prisma from '../config/db.js';

const HEALTH_TIPS = [
  {
    title: 'Daily Wellness: Iron & Hemoglobin Boost',
    message: 'Pairing iron-rich foods (spinach, lentils, pomegranate) with Vitamin C (citrus fruits) improves iron absorption by up to 3x.',
  },
  {
    title: 'Optimal Hydration & Blood Circulation',
    message: 'Maintaining daily water intake of 2.5L to 3L preserves healthy plasma volume and improves cardiovascular oxygen distribution.',
  },
  {
    title: 'Immune System Support with Vitamin D',
    message: '15-20 minutes of morning sunlight helps synthesize Vitamin D3, supporting healthy bone density and lymphocyte activity.',
  },
  {
    title: 'Cardiovascular Vitality & Active Living',
    message: 'A brisk 30-minute walk daily lowers systolic blood pressure and enhances overall metabolic efficiency.',
  },
  {
    title: 'Pathology & Preventive Health Advisory',
    message: 'Regular periodic hemogram (CBC) and lipid testing ensure early detection of nutrient deficiencies and metabolic health.',
  },
];

/**
 * Initialize background cron jobs for Hemocare notifications:
 * - 8am daily -> health tip
 * - hourly -> meeting reminder 1h before
 * - 9am daily -> camp alert if camp in patient's city within 7 days
 */
export const initNotificationJobs = (): void => {
  console.log('⏰ Initializing Hemocare Notification Schedulers (node-cron)...');

  // 1. Daily Health Tip at 8:00 AM ('0 8 * * *')
  cron.schedule('0 8 * * *', async () => {
    try {
      console.log('🚀 Running 8:00 AM Daily Health Tip Job...');
      await triggerDailyHealthTips();
    } catch (err) {
      console.error('Error in daily health tip cron:', err);
    }
  });

  // 2. Hourly Meeting Reminder 1 hour before scheduled time ('0 * * * *')
  cron.schedule('0 * * * *', async () => {
    try {
      console.log('🚀 Running Hourly Doctor Meeting Reminder Job...');
      await triggerMeetingReminders();
    } catch (err) {
      console.error('Error in meeting reminder cron:', err);
    }
  });

  // 3. Daily Camp Alert at 9:00 AM ('0 9 * * *') for camps in patient city within 7 days
  cron.schedule('0 9 * * *', async () => {
    try {
      console.log('🚀 Running 9:00 AM Blood Camp Alert Job...');
      await triggerCampAlerts();
    } catch (err) {
      console.error('Error in camp alert cron:', err);
    }
  });

  console.log('✅ Hemocare Notification Schedulers successfully registered.');
};

/**
 * Helper function to trigger health tips (can also be invoked on demand or boot)
 */
export const triggerDailyHealthTips = async (): Promise<void> => {
  const users = await prisma.user.findMany({
    where: { role: { in: ['PATIENT', 'USER'] } },
    select: { id: true, name: true },
  });

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  for (const user of users) {
    const existing = await prisma.notification.findFirst({
      where: {
        patientId: user.id,
        type: 'health_tip',
        createdAt: { gte: startOfDay },
      },
    });

    if (!existing) {
      const tip = HEALTH_TIPS[Math.floor(Math.random() * HEALTH_TIPS.length)];
      await prisma.notification.create({
        data: {
          patientId: user.id,
          type: 'health_tip',
          title: tip.title,
          message: tip.message,
        },
      });
    }
  }
};

/**
 * Helper function to trigger meeting reminders 1h before scheduled meeting
 */
export const triggerMeetingReminders = async (): Promise<void> => {
  const now = new Date();
  const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
  const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);

  const upcomingMeetings = await prisma.meeting.findMany({
    where: {
      status: 'SCHEDULED',
      scheduledAt: {
        gte: now,
        lte: twoHoursLater,
      },
    },
    include: {
      doctor: true,
      patient: true,
    },
  });

  for (const meeting of upcomingMeetings) {
    const existing = await prisma.notification.findFirst({
      where: {
        patientId: meeting.patientId,
        type: 'meeting_reminder',
        title: { contains: meeting.doctor.name },
      },
    });

    if (!existing) {
      const formattedTime = new Date(meeting.scheduledAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      await prisma.notification.create({
        data: {
          patientId: meeting.patientId,
          type: 'meeting_reminder',
          title: `Upcoming Consultation: ${meeting.doctor.name}`,
          message: `Reminder: Your ${meeting.mode.toLowerCase()} appointment with ${meeting.doctor.name} (${meeting.doctor.specialty}) is scheduled for today at ${formattedTime}. Please be prepared.`,
        },
      });
    }
  }
};

/**
 * Helper function to alert patients if a blood camp is happening in their city within 7 days
 */
export const triggerCampAlerts = async (): Promise<void> => {
  const now = new Date();
  const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const upcomingCamps = await prisma.camp.findMany({
    where: {
      date: {
        gte: now,
        lte: inSevenDays,
      },
    },
  });

  if (upcomingCamps.length === 0) return;

  const patients = await prisma.user.findMany({
    where: { role: { in: ['PATIENT', 'USER'] } },
    include: { profile: true },
  });

  for (const patient of patients) {
    const patientCity = patient.profile?.city?.trim().toLowerCase();
    const matchingCamps = upcomingCamps.filter(
      (c) => !patientCity || c.city.trim().toLowerCase() === patientCity
    );

    for (const camp of matchingCamps) {
      const existing = await prisma.notification.findFirst({
        where: {
          patientId: patient.id,
          type: 'camp_alert',
          title: { contains: camp.name },
        },
      });

      if (!existing) {
        const campDate = new Date(camp.date).toLocaleDateString();
        await prisma.notification.create({
          data: {
            patientId: patient.id,
            type: 'camp_alert',
            title: `Blood Camp in ${camp.city}: ${camp.name}`,
            message: `A community blood donation camp is taking place at ${camp.address} on ${campDate} (${camp.time}). Organizer: ${camp.organizer}.`,
          },
        });
      }
    }
  }
};
