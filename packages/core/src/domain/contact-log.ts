import { normalizeOptionalText } from "./person";

export type ContactChannel = "in_person" | "phone" | "message" | "email" | "video" | "other";

export type ContactLog = {
  id: string;
  userId: string;
  personId: string;
  contactedAt: string;
  channel: ContactChannel;
  summary: string;
  nextAction?: string;
  createdAt: string;
};

export type NewContactLog = {
  userId: string;
  personId: string;
  contactedAt: string;
  channel: ContactChannel;
  summary: string;
  nextAction?: string;
};

export function createContactLog(input: NewContactLog, now = new Date()): ContactLog {
  const summary = input.summary.trim();

  if (!summary) {
    throw new Error("Contact summary is required.");
  }

  return {
    id: crypto.randomUUID(),
    userId: input.userId,
    personId: input.personId,
    contactedAt: new Date(input.contactedAt).toISOString(),
    channel: input.channel,
    summary,
    nextAction: normalizeOptionalText(input.nextAction),
    createdAt: now.toISOString()
  };
}
