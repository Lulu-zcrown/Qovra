// Sample records matching the Figma design, used by "Add sample data" in local mode.
import { dayKey } from '@/lib/dates';
import { uuid } from '@/lib/secure';
import type { Appointment, ChatMessage, DoseLog, Medication, MoodEntry, Order } from '@/lib/types';

export function sampleData() {
  const now = new Date();
  const iso = (d: Date) => d.toISOString();
  const daysAgo = (n: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - n);
    return d;
  };

  const ibuprofen: Medication = {
    id: uuid(),
    name: 'Ibuprofen',
    dose: '300mg',
    unit: 'Capsule',
    quantity: 1,
    perBox: 30,
    remaining: 4,
    forWhom: 'Myself',
    timing: 'After Meal',
    instructions: 'Take with water, avoid alcohol.',
    times: ['08:00', '20:00'],
    days: [],
    active: true,
    createdAt: iso(daysAgo(20)),
  };
  const panadol: Medication = {
    id: uuid(),
    name: 'Panadol',
    dose: '150mg',
    unit: 'Capsule',
    quantity: 2,
    perBox: 24,
    remaining: 18,
    forWhom: 'Myself',
    timing: 'After Meal',
    instructions: 'Do not exceed the stated dose.',
    times: ['10:30'],
    days: [],
    active: true,
    createdAt: iso(daysAgo(20)),
  };

  const doses: DoseLog[] = [];
  for (let i = 1; i <= 20; i++) {
    const d = dayKey(daysAgo(i));
    doses.push({ id: uuid(), medicationId: ibuprofen.id, date: d, time: '08:00', status: i === 3 ? 'skipped' : 'taken', at: iso(daysAgo(i)) });
    if (i !== 9) doses.push({ id: uuid(), medicationId: ibuprofen.id, date: d, time: '20:00', status: 'taken', at: iso(daysAgo(i)) });
    doses.push({ id: uuid(), medicationId: panadol.id, date: d, time: '10:30', status: 'taken', at: iso(daysAgo(i)) });
  }

  const order = (code: string, status: Order['status'], ago: number, method: Order['method'] = 'delivery'): Order => ({
    id: uuid(),
    code,
    medicationId: ibuprofen.id,
    medicationName: 'Ibuprofen 300mg',
    packs: 2,
    method,
    pharmacyId: 'lekki',
    address: '12 Admiralty Way, Lekki, Lagos',
    scheduledFor: iso(daysAgo(ago - 2)),
    status,
    createdAt: iso(daysAgo(ago)),
    approvedAt: status === 'pending' ? undefined : iso(daysAgo(ago - 1)),
    deliveredAt: status === 'delivered' ? iso(daysAgo(ago - 2)) : undefined,
  });

  const orders = [
    order('QV-1023', 'delivered', 30),
    order('QV-1024', 'delivered', 14),
    order('QV-1025', 'in_transit', 2),
    order('QV-1026', 'pending', 0),
  ];

  const nextWeek = new Date(now);
  nextWeek.setDate(now.getDate() + 5);
  nextWeek.setHours(11, 30, 0, 0);
  const appointments: Appointment[] = [
    { id: uuid(), doctorId: 'dr-tyrone', doctorName: 'Dr Tyrone', specialty: 'General Practitioner', at: iso(nextWeek), status: 'booked', createdAt: iso(now) },
  ];

  const messages: ChatMessage[] = [
    { id: uuid(), thread: 'dr-max', author: 'me', text: 'Hello! Dr Max', at: iso(daysAgo(1)) },
    { id: uuid(), thread: 'dr-max', author: 'Dr Max', text: 'Hello! How are you?', at: iso(daysAgo(1)) },
    { id: uuid(), thread: 'dr-max', author: 'me', text: 'I have a question about my result.', at: iso(daysAgo(1)) },
  ];

  const moods: MoodEntry[] = [
    { id: uuid(), mood: 'good', note: 'A little more hopeful after checking in.', at: iso(daysAgo(1)) },
  ];

  return { medications: [ibuprofen, panadol], doses, orders, appointments, messages, moods };
}
