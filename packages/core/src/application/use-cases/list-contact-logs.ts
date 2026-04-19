import type { ContactLog } from "../../domain/contact-log";
import type { ContactLogRepository } from "../ports/contact-log-repository";

export type ListContactLogsUseCaseQuery = {
  userId: string;
  personId?: string;
  limit?: number;
};

export class ListContactLogsUseCase {
  constructor(private readonly contactLogs: ContactLogRepository) {}

  async execute(query: ListContactLogsUseCaseQuery): Promise<ContactLog[]> {
    return this.contactLogs.listByUser({
      userId: query.userId,
      personId: query.personId,
      limit: query.limit ?? 30
    });
  }
}
