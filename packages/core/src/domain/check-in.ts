import type { ContactLog } from "./contact-log";
import type { Person } from "./person";

export type CheckInReminder = {
  id: string;
  userId: string;
  personId: string;
  personName: string;
  dueDate: string;
  reason: string;
  status: "due" | "upcoming";
  lastContactedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export function createCheckInReminder(person: Person, latestContact?: ContactLog, now = new Date()): CheckInReminder | undefined {
  if (!person.checkInCadenceDays) {
    return undefined;
  }

  const basis = latestContact?.contactedAt ?? person.createdAt;
  const dueDate = addDays(new Date(basis), person.checkInCadenceDays).toISOString();
  const status = dueDate <= now.toISOString() ? "due" : "upcoming";

  return {
    id: `${person.id}:${dueDate.slice(0, 10)}`,
    userId: person.userId,
    personId: person.id,
    personName: person.name,
    dueDate,
    reason: latestContact ? "최근 연락 이후 설정한 주기가 지났습니다." : "등록 이후 아직 연락 기록이 없습니다.",
    status,
    lastContactedAt: latestContact?.contactedAt,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  };
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}
