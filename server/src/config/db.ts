import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Always resolve to server/prisma/dev_db.json regardless of process.cwd()
const serverRoot = path.resolve(__dirname, '../../');
const prismaDirectory = path.join(serverRoot, 'prisma');
if (!fs.existsSync(prismaDirectory)) {
  fs.mkdirSync(prismaDirectory, { recursive: true });
}
const DB_FILE_PATH = path.join(prismaDirectory, 'dev_db.json');

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  phone?: string | null;
  blood_group?: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface UserProfileRecord {
  id: string;
  user_id: string;
  full_name: string;
  dob?: Date | null;
  gender?: string | null;
  weight_kg?: number | null;
  height_cm?: number | null;
  bmi?: number | null;
  blood_group?: string | null;
  city?: string | null;
  address?: string | null;
  emergency_contact?: string | null;
  conditions?: string | null;
  allergies?: string | null;
  preferred_doctor_id?: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface DoctorRecord {
  id: string;
  name: string;
  specialty: string;
  hospital_name: string;
  phone: string;
  email: string;
  qualification?: string | null;
  experience_yrs?: number | null;
  avatar_url?: string | null;
  is_available: boolean;
  city?: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface DoctorMessageRecord {
  id: string;
  user_id: string;
  doctor_id: string;
  sender: string;
  message: string;
  read_at?: Date | null;
  created_at: Date;
}

export interface ReportRecord {
  id: string;
  user_id: string;
  file_name: string;
  file_url?: string | null;
  file_type?: string | null;
  file_size?: number | null;
  extracted_text?: string | null;
  summary?: string | null;
  abnormal_values?: string | null;
  risk_flags?: string | null;
  suggested_step?: string | null;
  is_flagged: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ChatMessageRecord {
  id: string;
  patientId: string;
  role: string;
  content: string;
  createdAt: Date;
}

export interface MedicineRecord {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl?: string | null;
  category?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MedicineOrderRecord {
  id: string;
  patientId: string;
  items: string; // JSON string
  totalAmount: number;
  status: string; // Placed | Packed | Out for Delivery | Delivered
  deliveryAddress: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MeetingRecord {
  id: string;
  patientId: string;
  doctorId: string;
  scheduledAt: Date;
  mode: string; // VIDEO | IN_PERSON | AUDIO
  status: string; // SCHEDULED | COMPLETED | CANCELLED
  notes?: string | null;
  joinLink?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CampRecord {
  id: string;
  name: string;
  city: string;
  address: string;
  date: Date;
  time: string;
  organizer: string;
  contact: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationRecord {
  id: string;
  patientId: string;
  type: string;
  title: string;
  message: string;
  scheduledAt: Date;
  readAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface DatabaseSchema {
  users: UserRecord[];
  user_profiles: UserProfileRecord[];
  reports: ReportRecord[];
  doctors: DoctorRecord[];
  doctor_messages: DoctorMessageRecord[];
  notifications: NotificationRecord[];
  chat_messages: ChatMessageRecord[];
  medicines: MedicineRecord[];
  medicine_orders: MedicineOrderRecord[];
  meetings: MeetingRecord[];
  camps: CampRecord[];
}

export class LocalDatabaseEngine {
  private dbFilePath: string = DB_FILE_PATH;
  private data: DatabaseSchema;

  constructor() {
    this.data = this.loadData();
  }

  private loadData(): DatabaseSchema {
    try {
      if (fs.existsSync(this.dbFilePath)) {
        const raw = fs.readFileSync(this.dbFilePath, 'utf-8');
        const parsed = JSON.parse(raw);

        return {
          users: (parsed.users || []).map((u: any) => ({
            ...u,
            created_at: new Date(u.created_at),
            updated_at: new Date(u.updated_at),
          })),
          user_profiles: (parsed.user_profiles || []).map((p: any) => ({
            ...p,
            dob: p.dob ? new Date(p.dob) : null,
            created_at: new Date(p.created_at),
            updated_at: new Date(p.updated_at),
          })),
          reports: (parsed.reports || []).map((rep: any) => ({
            ...rep,
            created_at: new Date(rep.created_at),
            updated_at: new Date(rep.updated_at),
          })),
          doctors: (parsed.doctors || []).map((d: any) => ({
            ...d,
            city: d.city || 'Pune',
            created_at: new Date(d.created_at),
            updated_at: new Date(d.updated_at),
          })),
          doctor_messages: (parsed.doctor_messages || []).map((dm: any) => ({
            ...dm,
            read_at: dm.read_at ? new Date(dm.read_at) : null,
            created_at: new Date(dm.created_at),
          })),
          notifications: (parsed.notifications || []).map((n: any) => ({
            id: n.id,
            patientId: n.patientId || n.user_id,
            type: n.type,
            title: n.title,
            message: n.message,
            scheduledAt: new Date(n.scheduledAt || n.scheduled_at || n.createdAt || n.created_at || Date.now()),
            readAt: n.readAt ? new Date(n.readAt) : n.read_at ? new Date(n.read_at) : null,
            createdAt: new Date(n.createdAt || n.created_at || Date.now()),
            updatedAt: new Date(n.updatedAt || n.updated_at || Date.now()),
          })),
          chat_messages: (parsed.chat_messages || parsed.chatMessages || []).map((cm: any) => ({
            id: cm.id,
            patientId: cm.patientId || cm.user_id,
            role: cm.role,
            content: cm.content,
            createdAt: new Date(cm.createdAt || cm.created_at || Date.now()),
          })),
          medicines: (parsed.medicines || []).map((m: any) => ({
            ...m,
            price: Number(m.price) || 0,
            stock: Number(m.stock) || 0,
            createdAt: new Date(m.createdAt || m.created_at || Date.now()),
            updatedAt: new Date(m.updatedAt || m.updated_at || Date.now()),
          })),
          medicine_orders: (parsed.medicine_orders || []).map((mo: any) => ({
            ...mo,
            totalAmount: Number(mo.totalAmount) || 0,
            createdAt: new Date(mo.createdAt || mo.created_at || Date.now()),
            updatedAt: new Date(mo.updatedAt || mo.updated_at || Date.now()),
          })),
          meetings: (parsed.meetings || []).map((mt: any) => ({
            ...mt,
            scheduledAt: new Date(mt.scheduledAt || mt.scheduled_at),
            createdAt: new Date(mt.createdAt || mt.created_at || Date.now()),
            updatedAt: new Date(mt.updatedAt || mt.updated_at || Date.now()),
          })),
          camps: (parsed.camps || []).map((c: any) => ({
            ...c,
            date: new Date(c.date),
            createdAt: new Date(c.createdAt || c.created_at || Date.now()),
            updatedAt: new Date(c.updatedAt || c.updated_at || Date.now()),
          })),
        };
      }
    } catch (e) {
      console.warn('Error reading dev_db.json from disk:', e);
    }

    return {
      users: [],
      user_profiles: [],
      reports: [],
      doctors: [],
      doctor_messages: [],
      notifications: [],
      chat_messages: [],
      medicines: [],
      medicine_orders: [],
      meetings: [],
      camps: [],
    };
  }

  public persist(): void {
    try {
      fs.writeFileSync(this.dbFilePath, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to persist database to disk:', err);
    }
  }

  private filterBySelect(obj: any, select?: Record<string, boolean>) {
    if (!select) return obj;
    const result: any = {};
    for (const key of Object.keys(select)) {
      if (select[key] && key in obj) {
        result[key] = obj[key];
      }
    }
    return result;
  }

  // --------------------------------------------------------------------------
  // USER TABLE OPERATIONS
  // --------------------------------------------------------------------------
  public user = {
    findUnique: async ({ where, select, include }: { where: { id?: string; email?: string }; select?: any; include?: any }) => {
      this.data = this.loadData();
      const match = this.data.users.find(
        (u) =>
          (where.id && u.id === where.id) ||
          (where.email && u.email.toLowerCase() === where.email.toLowerCase())
      );
      if (!match) return null;

      const res: any = { ...match };
      if (include?.profile || select?.profile) {
        const profile = this.data.user_profiles.find((p) => p.user_id === match.id);
        if (profile) {
          const profObj: any = { ...profile };
          if (include?.profile?.include?.preferred_doctor || select?.profile?.include?.preferred_doctor) {
            profObj.preferred_doctor = this.data.doctors.find((d) => d.id === profile.preferred_doctor_id) || null;
          }
          res.profile = profObj;
        } else {
          res.profile = null;
        }
      }

      if (select) {
        const selected = this.filterBySelect(res, select);
        if (select.profile) selected.profile = res.profile;
        return selected;
      }
      return res;
    },

    findMany: async (args?: { where?: any; select?: any; include?: any }) => {
      this.data = this.loadData();
      let list = this.data.users;
      if (args?.where) {
        list = list.filter((u) => {
          for (const key in args.where) {
            if (key === 'role' && typeof args.where[key] === 'object' && Array.isArray(args.where[key].in)) {
              if (!args.where[key].in.includes(u.role)) return false;
            } else if ((u as any)[key] !== args.where[key]) {
              return false;
            }
          }
          return true;
        });
      }
      return list.map((u) => {
        const res: any = { ...u };
        if (args?.include?.profile) {
          res.profile = this.data.user_profiles.find((p) => p.user_id === u.id) || null;
        }
        return args?.select ? this.filterBySelect(res, args.select) : res;
      });
    },

    create: async ({ data, select }: { data: any; select?: any }) => {
      this.data = this.loadData();
      const now = new Date();
      const newId = data.id || crypto.randomUUID();
      const existingIndex = this.data.users.findIndex((u) => u.id === newId);

      const newUser: UserRecord = {
        id: newId,
        name: data.name,
        email: data.email.toLowerCase().trim(),
        password_hash: data.password_hash,
        role: data.role || 'PATIENT',
        phone: data.phone || null,
        blood_group: data.blood_group || null,
        created_at: data.created_at || now,
        updated_at: data.updated_at || now,
      };

      if (existingIndex !== -1) {
        this.data.users[existingIndex] = newUser;
      } else {
        this.data.users.push(newUser);
      }
      this.persist();
      return select ? this.filterBySelect(newUser, select) : { ...newUser };
    },

    update: async ({ where, data, select, include }: { where: { id: string }; data: any; select?: any; include?: any }) => {
      this.data = this.loadData();
      const index = this.data.users.findIndex((u) => u.id === where.id);
      if (index === -1) throw new Error(`User with id ${where.id} not found`);
      const existing = this.data.users[index];

      const { profile: profileData, ...cleanUserData } = data;

      const updated: UserRecord = {
        ...existing,
        ...cleanUserData,
        updated_at: new Date(),
      };
      this.data.users[index] = updated;

      if (profileData?.upsert) {
        const { create: pCreate, update: pUpdate } = profileData.upsert;
        const profIdx = this.data.user_profiles.findIndex((p) => p.user_id === where.id);
        const now = new Date();
        if (profIdx !== -1) {
          this.data.user_profiles[profIdx] = {
            ...this.data.user_profiles[profIdx],
            ...pUpdate,
            updated_at: now,
          };
        } else {
          this.data.user_profiles.push({
            id: crypto.randomUUID(),
            user_id: where.id,
            full_name: pCreate.full_name || updated.name,
            dob: pCreate.dob || null,
            gender: pCreate.gender || null,
            weight_kg: pCreate.weight_kg || null,
            height_cm: pCreate.height_cm || null,
            bmi: pCreate.bmi || null,
            blood_group: pCreate.blood_group || updated.blood_group || null,
            city: pCreate.city || null,
            address: pCreate.address || null,
            emergency_contact: pCreate.emergency_contact || null,
            conditions: pCreate.conditions || null,
            allergies: pCreate.allergies || null,
            preferred_doctor_id: pCreate.preferred_doctor_id || null,
            created_at: now,
            updated_at: now,
          });
        }
      }

      this.persist();

      const res: any = { ...updated };
      if (include?.profile) {
        const prof = this.data.user_profiles.find((p) => p.user_id === where.id);
        if (prof) {
          const profObj: any = { ...prof };
          if (include?.profile?.include?.preferred_doctor) {
            profObj.preferred_doctor = this.data.doctors.find((d) => d.id === prof.preferred_doctor_id) || null;
          }
          res.profile = profObj;
        } else {
          res.profile = null;
        }
      }

      return select ? this.filterBySelect(res, select) : res;
    },

    deleteMany: async () => {
      this.data = this.loadData();
      const count = this.data.users.length;
      this.data.users = [];
      this.persist();
      return { count };
    },

    count: async () => {
      this.data = this.loadData();
      return this.data.users.length;
    },
  };

  // --------------------------------------------------------------------------
  // USER PROFILE OPERATIONS
  // --------------------------------------------------------------------------
  public userProfile = {
    findUnique: async ({ where, include }: { where: { user_id?: string; id?: string }; include?: any }) => {
      this.data = this.loadData();
      const match = this.data.user_profiles.find(
        (p) => (where.user_id && p.user_id === where.user_id) || (where.id && p.id === where.id)
      );
      if (!match) return null;
      const res: any = { ...match };
      if (include?.preferred_doctor) {
        res.preferred_doctor = this.data.doctors.find((d) => d.id === match.preferred_doctor_id) || null;
      }
      return res;
    },

    create: async ({ data }: { data: any }) => {
      this.data = this.loadData();
      const now = new Date();
      const newProfile: UserProfileRecord = {
        id: data.id || crypto.randomUUID(),
        user_id: data.user_id,
        full_name: data.full_name,
        dob: data.dob ? new Date(data.dob) : null,
        gender: data.gender || null,
        weight_kg: Number(data.weight_kg) || null,
        height_cm: Number(data.height_cm) || null,
        bmi: Number(data.bmi) || null,
        blood_group: data.blood_group || null,
        city: data.city || null,
        address: data.address || null,
        emergency_contact: data.emergency_contact || null,
        conditions: data.conditions || null,
        allergies: data.allergies || null,
        preferred_doctor_id: data.preferred_doctor_id || null,
        created_at: now,
        updated_at: now,
      };
      this.data.user_profiles.push(newProfile);
      this.persist();
      return { ...newProfile };
    },

    update: async ({ where, data, include }: { where: { user_id?: string; id?: string }; data: any; include?: any }) => {
      this.data = this.loadData();
      const index = this.data.user_profiles.findIndex(
        (p) => (where.user_id && p.user_id === where.user_id) || (where.id && p.id === where.id)
      );
      if (index === -1) throw new Error(`UserProfile not found`);
      const existing = this.data.user_profiles[index];
      const updated: UserProfileRecord = {
        ...existing,
        ...data,
        updated_at: new Date(),
      };
      this.data.user_profiles[index] = updated;
      this.persist();
      const res: any = { ...updated };
      if (include?.preferred_doctor) {
        res.preferred_doctor = this.data.doctors.find((d) => d.id === updated.preferred_doctor_id) || null;
      }
      return res;
    },

    upsert: async ({
      where,
      update,
      create,
      include,
    }: {
      where: { user_id?: string; id?: string };
      update: any;
      create: any;
      include?: any;
    }) => {
      this.data = this.loadData();
      const existing = await this.userProfile.findUnique({ where });
      if (existing) {
        return this.userProfile.update({ where, data: update, include });
      } else {
        const created = await this.userProfile.create({ data: create });
        const res: any = { ...created };
        if (include?.preferred_doctor) {
          res.preferred_doctor = this.data.doctors.find((d) => d.id === created.preferred_doctor_id) || null;
        }
        return res;
      }
    },

    deleteMany: async () => {
      this.data = this.loadData();
      const count = this.data.user_profiles.length;
      this.data.user_profiles = [];
      this.persist();
      return { count };
    },
  };

  // --------------------------------------------------------------------------
  // MEDICINES OPERATIONS (FEATURE A)
  // --------------------------------------------------------------------------
  public medicine = {
    findUnique: async ({ where }: { where: { id: string } }) => {
      this.data = this.loadData();
      const match = this.data.medicines.find((m) => m.id === where.id);
      return match ? { ...match } : null;
    },

    findMany: async (args?: { where?: any; orderBy?: any }) => {
      this.data = this.loadData();
      let list = [...this.data.medicines];
      if (args?.where) {
        list = list.filter((m) => {
          if (args.where.category && m.category !== args.where.category) return false;
          if (args.where.OR && Array.isArray(args.where.OR)) {
            const matches = args.where.OR.some((cond: any) => {
              if (cond.name?.contains) {
                return m.name.toLowerCase().includes(cond.name.contains.toLowerCase());
              }
              if (cond.description?.contains) {
                return m.description.toLowerCase().includes(cond.description.contains.toLowerCase());
              }
              return false;
            });
            if (!matches) return false;
          }
          return true;
        });
      }
      if (args?.orderBy?.name) {
        list.sort((a, b) => a.name.localeCompare(b.name));
      }
      return list.map((m) => ({ ...m }));
    },

    create: async ({ data }: { data: any }) => {
      this.data = this.loadData();
      const now = new Date();
      const newMed: MedicineRecord = {
        id: data.id || crypto.randomUUID(),
        name: data.name,
        description: data.description || '',
        price: Number(data.price) || 0,
        stock: Number(data.stock) || 100,
        imageUrl: data.imageUrl || null,
        category: data.category || 'General',
        createdAt: now,
        updatedAt: now,
      };
      this.data.medicines.push(newMed);
      this.persist();
      return { ...newMed };
    },

    deleteMany: async () => {
      this.data = this.loadData();
      const count = this.data.medicines.length;
      this.data.medicines = [];
      this.persist();
      return { count };
    },
  };

  // --------------------------------------------------------------------------
  // MEDICINE ORDERS OPERATIONS (FEATURE A)
  // --------------------------------------------------------------------------
  public medicineOrder = {
    findUnique: async ({ where }: { where: { id: string } }) => {
      this.data = this.loadData();
      const match = this.data.medicine_orders.find((mo) => mo.id === where.id);
      return match ? { ...match } : null;
    },

    findMany: async (args?: { where?: any; orderBy?: any; take?: number; skip?: number }) => {
      this.data = this.loadData();
      let list = [...this.data.medicine_orders];
      if (args?.where) {
        list = list.filter((mo) => {
          if (args.where.patientId && mo.patientId !== args.where.patientId) return false;
          return true;
        });
      }
      list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      const skip = args?.skip || 0;
      const take = args?.take ? skip + args.take : list.length;
      return list.slice(skip, take).map((mo) => ({ ...mo }));
    },

    create: async ({ data }: { data: any }) => {
      this.data = this.loadData();
      const now = new Date();
      const newOrder: MedicineOrderRecord = {
        id: data.id || crypto.randomUUID(),
        patientId: data.patientId,
        items: typeof data.items === 'string' ? data.items : JSON.stringify(data.items),
        totalAmount: Number(data.totalAmount) || 0,
        status: data.status || 'Placed',
        deliveryAddress: data.deliveryAddress || '',
        createdAt: now,
        updatedAt: now,
      };
      this.data.medicine_orders.push(newOrder);
      this.persist();
      return { ...newOrder };
    },

    deleteMany: async () => {
      this.data = this.loadData();
      const count = this.data.medicine_orders.length;
      this.data.medicine_orders = [];
      this.persist();
      return { count };
    },
  };

  // --------------------------------------------------------------------------
  // MEETINGS OPERATIONS (FEATURE B)
  // --------------------------------------------------------------------------
  public meeting = {
    findMany: async (args?: { where?: any; include?: any; orderBy?: any; take?: number; skip?: number }) => {
      this.data = this.loadData();
      let list = [...this.data.meetings];
      if (args?.where) {
        list = list.filter((mt) => {
          if (args.where.patientId && mt.patientId !== args.where.patientId) return false;
          if (args.where.doctorId && mt.doctorId !== args.where.doctorId) return false;
          if (args.where.status && mt.status !== args.where.status) return false;
          if (args.where.scheduledAt?.gte && mt.scheduledAt < args.where.scheduledAt.gte) return false;
          if (args.where.scheduledAt?.lte && mt.scheduledAt > args.where.scheduledAt.lte) return false;
          return true;
        });
      }

      list.sort((a, b) => b.scheduledAt.getTime() - a.scheduledAt.getTime());
      const skip = args?.skip || 0;
      const take = args?.take ? skip + args.take : list.length;

      return list.slice(skip, take).map((mt) => {
        const item: any = { ...mt };
        if (args?.include?.doctor) {
          item.doctor = this.data.doctors.find((d) => d.id === mt.doctorId) || null;
        }
        if (args?.include?.patient) {
          item.patient = this.data.users.find((u) => u.id === mt.patientId) || null;
        }
        return item;
      });
    },

    create: async ({ data, include }: { data: any; include?: any }) => {
      this.data = this.loadData();
      const now = new Date();
      const newMeeting: MeetingRecord = {
        id: data.id || crypto.randomUUID(),
        patientId: data.patientId,
        doctorId: data.doctorId,
        scheduledAt: new Date(data.scheduledAt),
        mode: data.mode || 'VIDEO',
        status: data.status || 'SCHEDULED',
        notes: data.notes || null,
        joinLink: data.joinLink || null,
        createdAt: now,
        updatedAt: now,
      };
      this.data.meetings.push(newMeeting);
      this.persist();

      const item: any = { ...newMeeting };
      if (include?.doctor) {
        item.doctor = this.data.doctors.find((d) => d.id === newMeeting.doctorId) || null;
      }
      return item;
    },

    deleteMany: async () => {
      this.data = this.loadData();
      const count = this.data.meetings.length;
      this.data.meetings = [];
      this.persist();
      return { count };
    },
  };

  // --------------------------------------------------------------------------
  // CAMPS OPERATIONS (FEATURE C)
  // --------------------------------------------------------------------------
  public camp = {
    findMany: async (args?: { where?: any; orderBy?: any; take?: number; skip?: number }) => {
      this.data = this.loadData();
      let list = [...this.data.camps];
      if (args?.where) {
        list = list.filter((c) => {
          if (args.where.city?.contains && !c.city.toLowerCase().includes(args.where.city.contains.toLowerCase())) {
            return false;
          }
          if (args.where.date?.gte && c.date < args.where.date.gte) return false;
          if (args.where.date?.lte && c.date > args.where.date.lte) return false;
          return true;
        });
      }
      list.sort((a, b) => a.date.getTime() - b.date.getTime());
      const skip = args?.skip || 0;
      const take = args?.take ? skip + args.take : list.length;
      return list.slice(skip, take).map((c) => ({ ...c }));
    },

    create: async ({ data }: { data: any }) => {
      this.data = this.loadData();
      const now = new Date();
      const newCamp: CampRecord = {
        id: data.id || crypto.randomUUID(),
        name: data.name,
        city: data.city,
        address: data.address,
        date: new Date(data.date),
        time: data.time || '09:00 AM - 05:00 PM',
        organizer: data.organizer || '',
        contact: data.contact || '',
        createdAt: now,
        updatedAt: now,
      };
      this.data.camps.push(newCamp);
      this.persist();
      return { ...newCamp };
    },

    deleteMany: async () => {
      this.data = this.loadData();
      const count = this.data.camps.length;
      this.data.camps = [];
      this.persist();
      return { count };
    },
  };

  // --------------------------------------------------------------------------
  // NOTIFICATIONS (FEATURE D)
  // --------------------------------------------------------------------------
  public notification = {
    findFirst: async ({ where }: { where: any }) => {
      this.data = this.loadData();
      const match = this.data.notifications.find((n) => {
        if (where.patientId && n.patientId !== where.patientId) return false;
        if (where.user_id && n.patientId !== where.user_id) return false;
        if (where.type && n.type !== where.type) return false;
        if (where.createdAt?.gte && n.createdAt < where.createdAt.gte) return false;
        if (where.created_at?.gte && n.createdAt < where.created_at.gte) return false;
        if (where.title?.contains && !n.title.toLowerCase().includes(where.title.contains.toLowerCase())) return false;
        return true;
      });
      return match ? { ...match } : null;
    },

    findMany: async (args?: { where?: any; orderBy?: any }) => {
      this.data = this.loadData();
      let list = [...this.data.notifications];
      if (args?.where) {
        list = list.filter((n) => {
          if (args.where.patientId && n.patientId !== args.where.patientId) return false;
          if (args.where.user_id && n.patientId !== args.where.user_id) return false;
          if (args.where.type && n.type !== args.where.type) return false;
          if (args.where.readAt === null && n.readAt !== null) return false;
          if (args.where.read_at === null && n.readAt !== null) return false;
          return true;
        });
      }

      list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      return list.map((n) => ({ ...n }));
    },

    create: async ({ data }: { data: any }) => {
      this.data = this.loadData();
      const now = new Date();
      const newNotif: NotificationRecord = {
        id: data.id || crypto.randomUUID(),
        patientId: data.patientId || data.user_id,
        type: data.type || 'health_tip',
        title: data.title,
        message: data.message,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : data.scheduled_at ? new Date(data.scheduled_at) : now,
        readAt: data.readAt ? new Date(data.readAt) : data.read_at ? new Date(data.read_at) : null,
        createdAt: now,
        updatedAt: now,
      };
      this.data.notifications.push(newNotif);
      this.persist();
      return { ...newNotif };
    },

    updateMany: async ({ where, data }: { where: any; data: any }) => {
      this.data = this.loadData();
      let count = 0;
      for (const n of this.data.notifications) {
        if (where.id && n.id !== where.id) continue;
        if (where.patientId && n.patientId !== where.patientId) continue;
        if (where.user_id && n.patientId !== where.user_id) continue;
        if (where.readAt === null && n.readAt !== null) continue;
        if (where.read_at === null && n.readAt !== null) continue;

        if (data.readAt !== undefined) n.readAt = data.readAt ? new Date(data.readAt) : null;
        if (data.read_at !== undefined) n.readAt = data.read_at ? new Date(data.read_at) : null;
        n.updatedAt = new Date();
        count++;
      }
      this.persist();
      return { count };
    },

    deleteMany: async (args?: { where?: any }) => {
      this.data = this.loadData();
      if (!args?.where) {
        const count = this.data.notifications.length;
        this.data.notifications = [];
        this.persist();
        return { count };
      }

      const initialCount = this.data.notifications.length;
      this.data.notifications = this.data.notifications.filter((n) => {
        if (args.where.id && n.id === args.where.id) return false;
        if (args.where.patientId && n.patientId === args.where.patientId) return false;
        if (args.where.user_id && n.patientId === args.where.user_id) return false;
        return true;
      });
      const count = initialCount - this.data.notifications.length;
      this.persist();
      return { count };
    },
  };

  // --------------------------------------------------------------------------
  // REPORTS
  // --------------------------------------------------------------------------
  public report = {
    findUnique: async ({ where }: { where: { id: string } }) => {
      this.data = this.loadData();
      const match = this.data.reports.find((r) => r.id === where.id);
      return match ? { ...match } : null;
    },

    findFirst: async ({ where }: { where: any }) => {
      this.data = this.loadData();
      const match = this.data.reports.find((r) => {
        if (where.id && r.id !== where.id) return false;
        if (where.user_id && r.user_id !== where.user_id) return false;
        return true;
      });
      return match ? { ...match } : null;
    },

    findMany: async (args?: { where?: any; include?: any; orderBy?: any; take?: number }) => {
      this.data = this.loadData();
      let list = [...this.data.reports];
      if (args?.where) {
        list = list.filter((r) => {
          if (args.where.user_id && r.user_id !== args.where.user_id) return false;
          if (args.where.is_flagged !== undefined && r.is_flagged !== args.where.is_flagged) return false;
          return true;
        });
      }

      list.sort((a, b) => b.created_at.getTime() - a.created_at.getTime());

      if (args?.take && args.take > 0) {
        list = list.slice(0, args.take);
      }

      return list.map((r) => {
        const item: any = { ...r };
        if (args?.include?.user) {
          item.user = this.data.users.find((u) => u.id === r.user_id) || null;
        }
        return item;
      });
    },

    create: async ({ data }: { data: any }) => {
      this.data = this.loadData();
      const now = new Date();
      const newReport: ReportRecord = {
        id: data.id || crypto.randomUUID(),
        user_id: data.user_id,
        file_name: data.file_name,
        file_url: data.file_url || null,
        file_type: data.file_type || null,
        file_size: Number(data.file_size) || null,
        extracted_text: data.extracted_text || null,
        summary: data.summary || null,
        abnormal_values: data.abnormal_values || null,
        risk_flags: data.risk_flags || null,
        suggested_step: data.suggested_step || null,
        is_flagged: Boolean(data.is_flagged),
        created_at: now,
        updated_at: now,
      };
      this.data.reports.push(newReport);
      this.persist();
      return { ...newReport };
    },

    delete: async ({ where }: { where: { id: string } }) => {
      this.data = this.loadData();
      const idx = this.data.reports.findIndex((r) => r.id === where.id);
      if (idx === -1) throw new Error(`Report not found`);
      const deleted = this.data.reports.splice(idx, 1)[0];
      this.persist();
      return deleted;
    },

    deleteMany: async () => {
      this.data = this.loadData();
      const count = this.data.reports.length;
      this.data.reports = [];
      this.persist();
      return { count };
    },
  };

  // --------------------------------------------------------------------------
  // DOCTORS & MESSAGES
  // --------------------------------------------------------------------------
  public doctor = {
    findUnique: async ({ where }: { where: { id: string } }) => {
      this.data = this.loadData();
      const match = this.data.doctors.find((d) => d.id === where.id);
      return match ? { ...match } : null;
    },

    findMany: async (args?: { where?: any; include?: any; orderBy?: any }) => {
      this.data = this.loadData();
      let list = [...this.data.doctors];
      if (args?.where) {
        list = list.filter((d) => {
          if (args.where.is_available !== undefined && d.is_available !== args.where.is_available) return false;
          if (args.where.city) {
            const searchCity = String(args.where.city).toLowerCase().trim();
            const docCity = (d.city || 'Pune').toLowerCase().trim();
            if (!docCity.includes(searchCity) && !searchCity.includes(docCity)) return false;
          }
          return true;
        });
      }

      if (args?.orderBy?.experience_yrs) {
        list.sort((a, b) => (b.experience_yrs || 0) - (a.experience_yrs || 0));
      }

      return list.map((d) => ({ ...d }));
    },

    create: async ({ data }: { data: any }) => {
      this.data = this.loadData();
      const now = new Date();
      const newDoctor: DoctorRecord = {
        id: data.id || crypto.randomUUID(),
        name: data.name,
        specialty: data.specialty,
        hospital_name: data.hospital_name,
        phone: data.phone,
        email: data.email,
        qualification: data.qualification || null,
        experience_yrs: Number(data.experience_yrs) || 5,
        avatar_url: data.avatar_url || null,
        is_available: data.is_available !== undefined ? Boolean(data.is_available) : true,
        city: data.city || 'Pune',
        created_at: now,
        updated_at: now,
      };
      this.data.doctors.push(newDoctor);
      this.persist();
      return { ...newDoctor };
    },

    count: async () => {
      this.data = this.loadData();
      return this.data.doctors.length;
    },

    deleteMany: async () => {
      this.data = this.loadData();
      const count = this.data.doctors.length;
      this.data.doctors = [];
      this.persist();
      return { count };
    },
  };

  public doctorMessage = {
    findMany: async (args?: { where?: any; orderBy?: any }) => {
      this.data = this.loadData();
      let list = [...this.data.doctor_messages];
      if (args?.where) {
        list = list.filter((m) => {
          if (args.where.user_id && m.user_id !== args.where.user_id) return false;
          if (args.where.doctor_id && m.doctor_id !== args.where.doctor_id) return false;
          return true;
        });
      }

      list.sort((a, b) => a.created_at.getTime() - b.created_at.getTime());
      return list.map((m) => ({ ...m }));
    },

    create: async ({ data }: { data: any }) => {
      this.data = this.loadData();
      const now = new Date();
      const newMsg: DoctorMessageRecord = {
        id: data.id || crypto.randomUUID(),
        user_id: data.user_id,
        doctor_id: data.doctor_id,
        sender: data.sender || 'USER',
        message: data.message,
        read_at: data.read_at ? new Date(data.read_at) : null,
        created_at: now,
      };
      this.data.doctor_messages.push(newMsg);
      this.persist();
      return { ...newMsg };
    },

    deleteMany: async () => {
      this.data = this.loadData();
      const count = this.data.doctor_messages.length;
      this.data.doctor_messages = [];
      this.persist();
      return { count };
    },
  };

  // --------------------------------------------------------------------------
  // CHAT MESSAGES
  // --------------------------------------------------------------------------
  public chatMessage = {
    findMany: async (args?: { where?: any; orderBy?: any; take?: number }) => {
      this.data = this.loadData();
      let list = [...this.data.chat_messages];
      if (args?.where) {
        list = list.filter((m) => {
          if (args.where.patientId && m.patientId !== args.where.patientId) return false;
          if (args.where.user_id && m.patientId !== args.where.user_id) return false;
          if (args.where.role && m.role !== args.where.role) return false;
          return true;
        });
      }

      if (args?.orderBy?.createdAt === 'desc' || args?.orderBy?.created_at === 'desc') {
        list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      } else {
        list.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      }

      if (args?.take && args.take > 0) {
        list = list.slice(0, args.take);
      }

      return list.map((m) => ({ ...m }));
    },

    create: async ({ data }: { data: any }) => {
      this.data = this.loadData();
      const now = new Date();
      const newMsg: ChatMessageRecord = {
        id: data.id || `cm-${crypto.randomUUID()}`,
        patientId: data.patientId || data.user_id,
        role: data.role || 'user',
        content: data.content || data.message || '',
        createdAt: data.createdAt ? new Date(data.createdAt) : now,
      };
      this.data.chat_messages.push(newMsg);
      this.persist();
      return { ...newMsg };
    },

    deleteMany: async (args?: { where?: any }) => {
      this.data = this.loadData();
      if (!args?.where) {
        const count = this.data.chat_messages.length;
        this.data.chat_messages = [];
        this.persist();
        return { count };
      }
      const initialCount = this.data.chat_messages.length;
      this.data.chat_messages = this.data.chat_messages.filter((m) => {
        if (args.where.patientId && m.patientId === args.where.patientId) return false;
        if (args.where.user_id && m.patientId === args.where.user_id) return false;
        return true;
      });
      const count = initialCount - this.data.chat_messages.length;
      this.persist();
      return { count };
    },
  };

  // --------------------------------------------------------------------------
  // TRANSACTION & UTILITY
  // --------------------------------------------------------------------------
  public async $transaction<T>(fn: (tx: LocalDatabaseEngine) => Promise<T>): Promise<T> {
    return await fn(this);
  }

  public async $queryRaw(_query: any): Promise<any[]> {
    return [{ health: 1 }];
  }

  public async $disconnect(): Promise<void> {
    this.persist();
  }
}

// Singleton Instance: use real PrismaClient (Neon PostgreSQL) when DATABASE_URL is PostgreSQL
const dbUrl = (process.env.DATABASE_URL || '').trim();
export const isPostgresMode =
  process.env.USE_LOCAL_JSON_DB !== 'true' &&
  (dbUrl.startsWith('postgresql://') || dbUrl.startsWith('postgres://'));

export const prisma: PrismaClient = isPostgresMode
  ? new PrismaClient()
  : (new LocalDatabaseEngine() as unknown as PrismaClient);

export default prisma;
