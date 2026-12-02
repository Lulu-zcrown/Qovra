import { dayKey, daysInMonth } from './dates';
import { cancelMedication, scheduleMedication } from './notifications';
import type { DoseLog, Medication } from './types';

export type ScheduledDose = { med: Medication; time: string; date: string };

export function isScheduledOn(med: Medication, d: Date) {
  if (!med.active) return false;
  const created = new Date(med.createdAt);
  created.setHours(0, 0, 0, 0);
  const day = new Date(d);
  day.setHours(23, 59, 59, 999);
  if (day < created) return false;
  if (med.monthDay) return d.getDate() === Math.min(med.monthDay, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate());
  return med.days.length === 0 || med.days.includes(d.getDay());
}

export function dosesForDay(meds: Medication[], d: Date): ScheduledDose[] {
  const date = dayKey(d);
  return meds
    .filter((m) => isScheduledOn(m, d))
    .flatMap((med) => med.times.map((time) => ({ med, time, date })))
    .sort((a, b) => a.time.localeCompare(b.time));
}

export function findLog(doses: DoseLog[], medId: string, date: string, time: string) {
  return doses.find((l) => l.medicationId === medId && l.date === date && l.time === time);
}

/** Share of scheduled doses marked taken over the last `days` days (today counts only past times). */
export function adherence(meds: Medication[], doses: DoseLog[], days: number) {
  let total = 0;
  let taken = 0;
  const now = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    for (const s of dosesForDay(meds, d)) {
      if (i === 0) {
        const [h, m] = s.time.split(':').map(Number);
        if (h * 60 + m > now.getHours() * 60 + now.getMinutes()) continue;
      }
      total++;
      if (findLog(doses, s.med.id, s.date, s.time)?.status === 'taken') taken++;
    }
  }
  return { total, taken, percent: total ? Math.round((taken / total) * 100) : 0 };
}

/** Days this month on which every scheduled dose was taken. */
export function monthProgress(meds: Medication[], doses: DoseLog[], ref = new Date()) {
  const total = daysInMonth(ref);
  let completed = 0;
  for (let day = 1; day <= ref.getDate(); day++) {
    const d = new Date(ref.getFullYear(), ref.getMonth(), day);
    const scheduled = dosesForDay(meds, d);
    if (scheduled.length && scheduled.every((s) => findLog(doses, s.med.id, s.date, s.time)?.status === 'taken')) completed++;
  }
  return { completed, total };
}

export function dayState(meds: Medication[], doses: DoseLog[], d: Date): 'done' | 'partial' | 'missed' | 'none' | 'future' {
  const scheduled = dosesForDay(meds, d);
  if (!scheduled.length) return 'none';
  if (dayKey(d) > dayKey(new Date())) return 'future';
  const logs = scheduled.map((s) => findLog(doses, s.med.id, s.date, s.time)?.status);
  if (logs.every((l) => l === 'taken')) return 'done';
  if (logs.some((l) => l === 'taken')) return 'partial';
  return dayKey(d) === dayKey(new Date()) ? 'partial' : 'missed';
}

export function daysLeft(med: Medication) {
  const perDay = med.quantity * Math.max(1, med.times.length) * (med.monthDay ? 1 / 30 : med.days.length ? med.days.length / 7 : 1);
  return perDay ? Math.floor(med.remaining / perDay) : Infinity;
}

export function needsRefill(med: Medication) {
  return med.active && daysLeft(med) <= 5;
}

export function nextDose(meds: Medication[], doses: DoseLog[]): (ScheduledDose & { at: Date }) | null {
  const now = new Date();
  for (let i = 0; i < 8; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    for (const s of dosesForDay(meds, d)) {
      const [h, m] = s.time.split(':').map(Number);
      const at = new Date(d);
      at.setHours(h, m, 0, 0);
      if (at > now && !findLog(doses, s.med.id, s.date, s.time)) return { ...s, at };
    }
  }
  return null;
}

export async function applyReminderPreference(meds: Medication[], enabled: boolean) {
  for (const m of meds) {
    if (enabled) await scheduleMedication(m);
    else await cancelMedication(m.id);
  }
}
