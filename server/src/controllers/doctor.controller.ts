import { Response } from 'express';
import { AuthenticatedRequest } from '../types/auth.types.js';
import prisma from '../config/db.js';
import { normalizeCityName } from '../data/cityCoords.js';
import { fetchOSMDoctors } from '../services/doctors/osmDoctors.js';

export const DEFAULT_DOCTORS_SEED = [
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

/**
 * Seed default fallback doctors if none exist in the database
 */
export const ensureDefaultDoctors = async (): Promise<void> => {
  const count = await prisma.doctor.count();
  if (count > 0) return;

  for (const doc of DEFAULT_DOCTORS_SEED) {
    await prisma.doctor.create({ data: doc });
  }
};

/**
 * Normalize string for doctor name deduplication
 */
const normalizeDocName = (name: string): string => {
  return (name || '')
    .toLowerCase()
    .replace(/^dr\.?\s*/i, '')
    .replace(/[^a-z0-9]/g, '');
};

/**
 * Controller: Get doctors for a city (Merged Seeded + OpenStreetMap Overpass)
 * Route: GET /api/patient/doctors or /api/user/doctors
 */
export const getDoctors = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    await ensureDefaultDoctors();

    let userCity: string | null = null;
    let preferredDoctorId: string | null = null;

    if (req.user) {
      const userProfile = await prisma.userProfile.findUnique({
        where: { user_id: req.user.id },
      });
      if (userProfile) {
        userCity = userProfile.city || null;
        preferredDoctorId = userProfile.preferred_doctor_id || null;
      }
    }

    // Determine target city: Query param > User Profile > Default 'Pune'
    const queryCity = typeof req.query.city === 'string' ? req.query.city : null;
    const forceRefresh = req.query.refresh === 'true';
    const targetCity = normalizeCityName(queryCity || userCity || 'Pune');

    // 1. Fetch seeded doctors for that city from DB
    const allSeededDoctors = await prisma.doctor.findMany({
      orderBy: { experience_yrs: 'desc' },
    });

    let citySeeded = allSeededDoctors.filter((d) => {
      const docCity = normalizeCityName((d as any).city || 'Pune');
      return docCity.toLowerCase() === targetCity.toLowerCase();
    });

    // If no seeded doctors in DB specifically for this city, show Pune/major seeded as fallback
    if (citySeeded.length === 0 && allSeededDoctors.length > 0) {
      citySeeded = allSeededDoctors.slice(0, 3);
    }

    const seededFormatted = citySeeded.map((doc) => ({
      id: doc.id,
      name: doc.name,
      specialty: doc.specialty,
      hospital_name: doc.hospital_name,
      city: (doc as any).city || targetCity,
      address: doc.hospital_name ? `${doc.hospital_name}, ${(doc as any).city || targetCity}` : targetCity,
      phone: doc.phone || null,
      email: doc.email,
      qualification: doc.qualification || 'MBBS / Specialist',
      experience_yrs: doc.experience_yrs || 5,
      avatar_url: doc.avatar_url,
      is_available: doc.is_available,
      source: 'seed',
      isPreferred: doc.id === preferredDoctorId,
    }));

    // 2. Fetch OpenStreetMap live doctors for the city
    let osmDoctors: any[] = [];
    try {
      osmDoctors = await fetchOSMDoctors(targetCity, { forceRefresh });
    } catch (osmErr) {
      console.warn('[OSM Service] Non-fatal error during fetch:', osmErr);
      osmDoctors = [];
    }

    // 3. Deduplicate OSM doctors by name against seeded doctors
    const seenNames = new Set<string>();
    for (const s of seededFormatted) {
      seenNames.add(normalizeDocName(s.name));
      if (s.hospital_name) seenNames.add(normalizeDocName(s.hospital_name));
    }

    const filteredOsmDoctors = osmDoctors.filter((osm) => {
      const normName = normalizeDocName(osm.name);
      const normHosp = normalizeDocName(osm.hospital_name);
      if (seenNames.has(normName) || seenNames.has(normHosp)) {
        return false;
      }
      seenNames.add(normName);
      return true;
    }).map((osm) => ({
      ...osm,
      isPreferred: osm.id === preferredDoctorId,
    }));

    // 4. Merge: Seeded doctors first, OSM doctors after
    let combinedDoctors = [...seededFormatted, ...filteredOsmDoctors];

    // 5. Pin preferred doctor to the very top if present
    if (preferredDoctorId) {
      combinedDoctors = combinedDoctors.sort((a, b) => {
        if (a.isPreferred && !b.isPreferred) return -1;
        if (!a.isPreferred && b.isPreferred) return 1;
        return 0;
      });
    }

    res.status(200).json({
      success: true,
      city: targetCity,
      preferredDoctorId,
      count: combinedDoctors.length,
      seededCount: seededFormatted.length,
      osmCount: filteredOsmDoctors.length,
      doctors: combinedDoctors,
    });
  } catch (error) {
    console.error('Error in getDoctors:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve doctors list.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Controller: Set preferred doctor on UserProfile
 * Route: POST /api/patient/doctors/:id/prefer or /api/user/doctors/:id/prefer
 */
export const setPreferredDoctor = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { id } = req.params;
    let doctor = await prisma.doctor.findUnique({
      where: { id },
    });

    // If doctor is an OSM doctor not yet in DB, create a record so relationships persist
    if (!doctor) {
      const { name, specialty, hospital_name, phone, address, city } = req.body || {};
      doctor = await prisma.doctor.create({
        data: {
          id,
          name: name || 'Specialist Physician',
          specialty: specialty || 'General Medicine',
          hospital_name: hospital_name || address || 'Specialist Healthcare Center',
          phone: phone || '+91-1800-HEMOCARE',
          email: `doc.${id.replace(/[^a-zA-Z0-9]/g, '')}@hemocare.org`,
          qualification: 'Registered Practitioner',
          experience_yrs: 8,
          city: city || 'Pune',
          is_available: true,
        },
      });
    }

    // Upsert user profile with preferred_doctor_id
    const updatedProfile = await prisma.userProfile.upsert({
      where: { user_id: req.user.id },
      create: {
        user_id: req.user.id,
        full_name: req.user.name,
        preferred_doctor_id: doctor.id,
      },
      update: {
        preferred_doctor_id: doctor.id,
      },
      include: {
        preferred_doctor: true,
      },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        patientId: req.user.id,
        type: 'followup',
        title: `Preferred Doctor Assigned: ${doctor.name}`,
        message: `${doctor.name} (${doctor.specialty} at ${doctor.hospital_name}) has been set as your primary medical contact.`,
      },
    });

    res.status(200).json({
      success: true,
      message: `${doctor.name} is now your preferred doctor.`,
      profile: updatedProfile,
      preferredDoctor: doctor,
    });
  } catch (error) {
    console.error('Error in setPreferredDoctor:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to set preferred doctor.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Controller: Send message to doctor
 * Route: POST /api/patient/doctors/:id/messages or /api/user/doctors/:id/messages
 */
export const sendMessageToDoctor = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { id: doctorId } = req.params;
    const { message, doctorName, specialty, hospitalName } = req.body;

    if (!message || !message.trim()) {
      res.status(400).json({ success: false, message: 'Message text cannot be empty.' });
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
          hospital_name: hospitalName || 'Medical Center',
          phone: '+91-1800-HEMOCARE',
          email: `doc.${doctorId.replace(/[^a-zA-Z0-9]/g, '')}@hemocare.org`,
          qualification: 'Registered Specialist',
          experience_yrs: 8,
          city: 'Pune',
          is_available: true,
        },
      });
    }

    // 1. Record user's message
    const userMsg = await prisma.doctorMessage.create({
      data: {
        user_id: req.user.id,
        doctor_id: doctorId,
        sender: 'USER',
        message: message.trim(),
      },
    });

    // 2. Generate contextual response from Doctor
    let autoReplyText = `Hello ${req.user.name}, thank you for reaching out. I have received your message regarding "${message.slice(0, 40)}${message.length > 40 ? '...' : ''}". In case of urgent requirements, please contact our clinic at ${doctor.phone}.`;

    const lower = message.toLowerCase();
    if (lower.includes('report') || lower.includes('hemoglobin') || lower.includes('anemia') || lower.includes('test')) {
      autoReplyText = `Hello ${req.user.name}, I reviewed your message regarding your lab findings. Please ensure your latest CBC report is uploaded on your Hemocare portal so I can review the detailed differential parameters.`;
    } else if (lower.includes('emergency') || lower.includes('urgent') || lower.includes('critical') || lower.includes('bleeding')) {
      autoReplyText = `[URGENT ATTENTION] ${req.user.name}, for acute trauma or critical requirement, please contact ${doctor.hospital_name} Emergency directly at ${doctor.phone}.`;
    }

    const doctorReply = await prisma.doctorMessage.create({
      data: {
        user_id: req.user.id,
        doctor_id: doctorId,
        sender: 'DOCTOR',
        message: autoReplyText,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Message dispatched successfully.',
      sentMessage: userMsg,
      reply: doctorReply,
    });
  } catch (error) {
    console.error('Error in sendMessageToDoctor:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message to doctor.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Controller: Get message history with a doctor
 * Route: GET /api/patient/doctors/:id/messages or /api/user/doctors/:id/messages
 */
export const getDoctorMessages = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { id: doctorId } = req.params;

    const messages = await prisma.doctorMessage.findMany({
      where: {
        user_id: req.user.id,
        doctor_id: doctorId,
      },
      orderBy: { created_at: 'asc' },
    });

    res.status(200).json({
      success: true,
      count: messages.length,
      messages,
    });
  } catch (error) {
    console.error('Error in getDoctorMessages:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve doctor messages.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
