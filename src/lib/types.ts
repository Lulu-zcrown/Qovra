export type ID = string;

export type Answers = {
  setupNow?: 'yes' | 'later';
  diagnosed?: string;
  takingArt?: string;
  adherence?: string;
  regularProvider?: string;
  telehealth?: string;
  mentalHealth?: string;
  communityAnonymous?: string;
  dataSharing?: string;
  deliveryPreference?: string;
};

export type Profile = {
  id: ID;
  name: string;
  email?: string;
  phone?: string;
  avatar: number; // index into the avatar set
  anonymous: boolean;
  alias: string; // e.g. ID011, shown in community spaces
  gender?: string;
  address?: string;
  answers: Answers;
  onboarded: boolean;
  notificationPrefs: { medication: boolean; refill: boolean; appointment: boolean };
  provider?: CareProvider;
  viralLoads?: { value: number; date: string }[];
  createdAt: string;
};

export type CareProvider = {
  name: string;
  specialty: string;
  phone: string;
  location: string;
  email?: string;
  doctorId?: string;
};

export type Medication = {
  id: ID;
  name: string;
  dose: string; // "300mg"
  unit: string; // "Capsule"
  quantity: number; // per intake
  perBox: number;
  remaining: number;
  forWhom: string;
  timing: string; // "After Meal"
  instructions?: string;
  times: string[]; // "08:00"
  /** 0 = Sunday … 6 = Saturday. Empty means every day. */
  days: number[];
  /** Set for monthly reminders: the day of the month (1-31). */
  monthDay?: number;
  active: boolean;
  createdAt: string;
};

export type DoseStatus = 'taken' | 'skipped';

export type DoseLog = {
  id: ID;
  medicationId: ID;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  status: DoseStatus;
  at: string;
};

export type OrderStatus = 'pending' | 'approved' | 'in_transit' | 'arrived' | 'delivered' | 'ready' | 'picked_up' | 'cancelled';

export type Order = {
  id: ID;
  code: string; // QV-1027
  medicationId?: ID;
  medicationName: string; // "Ibuprofen 300mg"
  packs: number;
  method: 'delivery' | 'pickup';
  pharmacyId: string;
  address: string;
  scheduledFor: string; // ISO
  status: OrderStatus;
  createdAt: string;
  approvedAt?: string;
  deliveredAt?: string;
  feedback?: { rating: number; text: string };
};

export type Appointment = {
  id: ID;
  doctorId: string;
  doctorName: string;
  specialty: string;
  at: string; // ISO
  status: 'booked' | 'cancelled';
  createdAt: string;
};

export type ChatMessage = {
  id: ID;
  thread: string; // doctor id or group id
  author: string; // 'me' or a display name/alias
  text: string;
  at: string;
};

export type MoodEntry = {
  id: ID;
  mood: MoodKey;
  note: string;
  at: string;
};

export type MoodKey = 'great' | 'good' | 'okay' | 'low' | 'bad';
