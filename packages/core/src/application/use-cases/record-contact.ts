import { createContactLog, type ContactChannel, type ContactLog } from "../../domain/contact-log";
import type { ContactLogRepository } from "../ports/contact-log-repository";
import type { PersonRepository } from "../ports/person-repository";

export type RecordContactCommand = {
  userId: string;
  personId: string;
  contactedAt: string;
  channel: ContactChannel;
  summary: string;
  nextAction?: string;
};

export class RecordContactUseCase {
  constructor(
    private readonly people: PersonRepository,
    private readonly contactLogs: ContactLogRepository
  ) {}

  async execute(command: RecordContactCommand): Promise<ContactLog> {
    const person = await this.people.findById(command.userId, command.personId);

    if (!person) {
      throw new Error("Person not found.");
    }

    const log = createContactLog(command);
    return this.contactLogs.save(log);
  }
}
