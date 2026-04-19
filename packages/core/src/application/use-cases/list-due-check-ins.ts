import { createCheckInReminder, type CheckInReminder } from "../../domain/check-in";
import type { ContactLogRepository } from "../ports/contact-log-repository";
import type { PersonRepository } from "../ports/person-repository";

export type ListDueCheckInsQuery = {
  userId: string;
  limit?: number;
  includeUpcoming?: boolean;
};

export class ListDueCheckInsUseCase {
  constructor(
    private readonly people: PersonRepository,
    private readonly contactLogs: ContactLogRepository
  ) {}

  async execute(query: ListDueCheckInsQuery): Promise<CheckInReminder[]> {
    const people = await this.people.listByUser({ userId: query.userId, limit: 500 });
    const logs = await this.contactLogs.listByUser({ userId: query.userId, limit: 1000 });
    const latestContactByPerson = new Map<string, (typeof logs)[number]>();

    for (const log of logs) {
      const existing = latestContactByPerson.get(log.personId);

      if (!existing || log.contactedAt > existing.contactedAt) {
        latestContactByPerson.set(log.personId, log);
      }
    }

    return people
      .map((person) => createCheckInReminder(person, latestContactByPerson.get(person.id)))
      .filter((reminder): reminder is CheckInReminder => Boolean(reminder))
      .filter((reminder) => query.includeUpcoming || reminder.status === "due")
      .sort((left, right) => left.dueDate.localeCompare(right.dueDate))
      .slice(0, query.limit ?? 30);
  }
}
