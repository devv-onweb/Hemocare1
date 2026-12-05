import bcrypt from 'bcryptjs';
import prisma from './db.js';
import { ensureDefaultDoctors } from '../controllers/doctor.controller.js';

const DEFAULT_MEDICINES = [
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

const DEFAULT_CAMPS = [
  {
    name: 'Hadapsar Rotary Blood Donation & Health Drive',
    city: 'Pune',
    address: 'Magarpatta City Club House, Hadapsar, Pune - 411028',
    daysFromNow: 2,
    time: '09:00 AM - 04:00 PM',
    organizer: 'Rotary Club of Pune & Sahyadri Blood Bank',
    contact: '+91 (020) 2689-1122',
  },
  {
    name: 'Shivaji Nagar Community Lifeline Blood Camp',
    city: 'Pune',
    address: 'Central Sports Ground, F.C. Road, Shivaji Nagar, Pune - 411005',
    daysFromNow: 4,
    time: '10:00 AM - 05:00 PM',
    organizer: 'Pune Red Cross Society & Sassoon General Hospital',
    contact: '+91 (020) 2553-4400',
  },
  {
    name: 'Kothrud Youth Voluntary Blood & Hemoglobin Screening',
    city: 'Pune',
    address: 'Yashwantrao Chavan Auditorium Complex, Kothrud, Pune - 411038',
    daysFromNow: 6,
    time: '08:30 AM - 03:30 PM',
    organizer: 'Lions Club of Pune Kothrud & Deenanath Mangeshkar Blood Center',
    contact: '+91 (020) 2544-7788',
  },
];

const DEMO_ACCOUNTS = [
  {
    name: 'Rohit Deshmukh',
    email: 'user@hemocare.org',
    password: 'UserPassword123!',
    role: 'PATIENT',
    phone: '+91-98201-99887',
    blood_group: 'O_POS',
    city: 'Pune',
  },
  {
    name: 'AIIMS Clinical Desk',
    email: 'hospital@aiims.edu',
    password: 'HospitalPassword123!',
    role: 'HOSPITAL',
    phone: '+91-11-2658-8500',
    blood_group: 'O_POS',
    city: 'Delhi',
  },
  {
    name: 'Hemocare System Admin',
    email: 'admin@bloodbank.org',
    password: 'AdminPassword123!',
    role: 'ADMIN',
    phone: '+91-20-2612-1000',
    blood_group: 'A_POS',
    city: 'Pune',
  },
  {
    name: 'Aarav Kulkarni',
    email: 'donor.aarav@example.com',
    password: 'DonorPassword123!',
    role: 'DONOR',
    phone: '+91-98220-45678',
    blood_group: 'O_NEG',
    city: 'Pune',
  },
];

/**
 * Idempotently ensures default catalog, camps, doctors, and demo accounts exist on startup.
 */
export const ensureDatabaseSeeded = async (): Promise<void> => {
  try {
    await ensureDefaultDoctors();

    const existingMeds = await prisma.medicine.findMany({ take: 1 });
    if (existingMeds.length === 0) {
      for (const med of DEFAULT_MEDICINES) {
        await prisma.medicine.create({ data: med });
      }
    }

    const existingCamps = await prisma.camp.findMany({ take: 1 });
    if (existingCamps.length === 0) {
      for (const c of DEFAULT_CAMPS) {
        await prisma.camp.create({
          data: {
            name: c.name,
            city: c.city,
            address: c.address,
            date: new Date(Date.now() + c.daysFromNow * 24 * 60 * 60 * 1000),
            time: c.time,
            organizer: c.organizer,
            contact: c.contact,
          },
        });
      }
    }

    for (const acc of DEMO_ACCOUNTS) {
      const existing = await prisma.user.findUnique({ where: { email: acc.email } });
      if (!existing) {
        const password_hash = await bcrypt.hash(acc.password, 10);
        const created = await prisma.user.create({
          data: {
            name: acc.name,
            email: acc.email,
            password_hash,
            role: acc.role,
            phone: acc.phone,
            blood_group: acc.blood_group,
          },
        });
        await prisma.userProfile.create({
          data: {
            user_id: created.id,
            full_name: acc.name,
            blood_group: acc.blood_group,
            city: acc.city,
            weight_kg: 70,
            height_cm: 175,
            bmi: 22.9,
          },
        });
      }
    }
  } catch (err) {
    console.warn('[SeedOnBoot] Non-fatal warning while ensuring initial records:', err);
  }
};
