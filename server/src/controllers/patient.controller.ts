import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../types/auth.types.js';
import prisma from '../config/db.js';

// -------------------------------------------------------------
// 1. MEDICINES & ORDERS
// -------------------------------------------------------------

/**
 * GET /api/patient/medicines
 * Retrieve medicines catalog with search/category support
 */
export const getMedicines = async (req: Request, res: Response): Promise<void> => {
  try {
    const { category, search } = req.query;

    const where: any = {};
    if (category && typeof category === 'string' && category !== 'ALL') {
      where.category = category;
    }
    if (search && typeof search === 'string' && search.trim()) {
      where.OR = [
        { name: { contains: search.trim() } },
        { description: { contains: search.trim() } },
      ];
    }

    const medicines = await prisma.medicine.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    res.status(200).json({
      success: true,
      count: medicines.length,
      medicines,
    });
  } catch (error) {
    console.error('Error fetching medicines:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve medicines catalog.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * POST /api/patient/medicines/order
 * Place a new medicine order (Items: JSON, Status: Placed -> Packed -> Out for Delivery -> Delivered)
 */
export const placeMedicineOrder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { items, totalAmount, deliveryAddress } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ success: false, message: 'Order must contain at least one medicine item.' });
      return;
    }

    if (!deliveryAddress || !deliveryAddress.trim()) {
      res.status(400).json({ success: false, message: 'Delivery address is required.' });
      return;
    }

    const calculatedTotal = items.reduce(
      (sum: number, item: any) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
      0
    );
    const finalAmount = totalAmount ? Number(totalAmount) : calculatedTotal;

    const order = await prisma.medicineOrder.create({
      data: {
        patientId: req.user.id,
        items: JSON.stringify(items),
        totalAmount: finalAmount,
        status: 'Placed',
        deliveryAddress: deliveryAddress.trim(),
      },
    });

    // Create confirmation notification for patient
    await prisma.notification.create({
      data: {
        patientId: req.user.id,
        type: 'order_status',
        title: `Medicine Order Placed (ID: ${order.id.slice(0, 8)})`,
        message: `Your order for ${items.length} item(s) totaling ₹${finalAmount.toFixed(2)} has been placed. Delivery address: ${deliveryAddress.trim()}. Status: Placed.`,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Medicine order placed successfully.',
      order: {
        ...order,
        items: JSON.parse(order.items),
      },
    });
  } catch (error) {
    console.error('Error placing medicine order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to place medicine order.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * GET /api/patient/orders
 * Retrieve orders placed by the authenticated patient
 */
export const getPatientOrders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const rawOrders = await prisma.medicineOrder.findMany({
      where: { patientId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });

    const orders = rawOrders.map((o) => ({
      ...o,
      items: (() => {
        try {
          return JSON.parse(o.items);
        } catch {
          return [];
        }
      })(),
    }));

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error('Error fetching patient orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve medicine orders.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// -------------------------------------------------------------
// 2. DOCTOR MEETINGS & CONSULTATIONS
// -------------------------------------------------------------

/**
 * POST /api/patient/meetings
 * Book a consultation meeting with a doctor
 */
export const bookMeeting = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { doctorId, scheduledAt, mode, notes, doctorName, specialty, hospitalName } = req.body;

    if (!doctorId) {
      res.status(400).json({ success: false, message: 'Doctor ID is required.' });
      return;
    }

    if (!scheduledAt) {
      res.status(400).json({ success: false, message: 'Meeting date and time is required.' });
      return;
    }

    let doctor = await prisma.doctor.findUnique({
      where: { id: doctorId },
    });

    if (!doctor) {
      doctor = await prisma.doctor.create({
        data: {
          id: doctorId,
          name: doctorName || 'Dr. Specialist Physician',
          specialty: specialty || 'General Medicine',
          hospital_name: hospitalName || 'Specialist Healthcare Center',
          phone: '+91-1800-HEMOCARE',
          email: `doc.${doctorId.replace(/[^a-zA-Z0-9]/g, '')}@hemocare.org`,
          qualification: 'Registered Practitioner',
          experience_yrs: 8,
          city: 'Pune',
          is_available: true,
        },
      });
    }

    const parsedDate = new Date(scheduledAt);
    if (isNaN(parsedDate.getTime())) {
      res.status(400).json({ success: false, message: 'Invalid scheduledAt date format.' });
      return;
    }

    const joinLink = `https://meet.hemocare.org/room/${doctor.id.slice(0, 6)}-${Date.now().toString().slice(-6)}`;

    const meeting = await prisma.meeting.create({
      data: {
        patientId: req.user.id,
        doctorId: doctor.id,
        scheduledAt: parsedDate,
        mode: mode || 'VIDEO',
        status: 'SCHEDULED',
        notes: notes ? notes.trim() : null,
        joinLink,
      },
      include: {
        doctor: true,
      },
    });

    // Create confirmation notification
    await prisma.notification.create({
      data: {
        patientId: req.user.id,
        type: 'meeting_reminder',
        title: `Appointment Confirmed: ${doctor.name}`,
        message: `Your ${mode || 'Video'} consultation with ${doctor.name} (${doctor.specialty}) is scheduled for ${parsedDate.toLocaleString()}. Join link: ${joinLink}`,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Consultation meeting booked successfully.',
      meeting,
    });
  } catch (error) {
    console.error('Error booking meeting:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to book doctor meeting.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * GET /api/patient/meetings
 * List all upcoming and past consultation meetings
 */
export const getPatientMeetings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const meetings = await prisma.meeting.findMany({
      where: { patientId: req.user.id },
      include: {
        doctor: true,
      },
      orderBy: { scheduledAt: 'desc' },
    });

    res.status(200).json({
      success: true,
      count: meetings.length,
      meetings,
    });
  } catch (error) {
    console.error('Error retrieving meetings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve meetings.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// -------------------------------------------------------------
// 3. BLOOD DONATION CAMPS
// -------------------------------------------------------------

/**
 * GET /api/patient/camps
 * Retrieve upcoming blood donation camps
 */
export const getCamps = async (req: Request, res: Response): Promise<void> => {
  try {
    const { city } = req.query;

    const where: any = {};
    if (city && typeof city === 'string' && city.trim()) {
      where.city = { contains: city.trim() };
    }

    const camps = await prisma.camp.findMany({
      where,
      orderBy: { date: 'asc' },
    });

    res.status(200).json({
      success: true,
      count: camps.length,
      camps,
    });
  } catch (error) {
    console.error('Error fetching camps:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve blood donation camps.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
