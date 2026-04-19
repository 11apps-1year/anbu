import type { ContactLog } from "../../domain/contact-log";

export type ListContactLogsQuery = {
  userId: string;
  personId?: string;
  limit?: number;
};

export interface ContactLogRepository {
  save(log: ContactLog): Promise<ContactLog>;
  listByUser(query: ListContactLogsQuery): Promise<ContactLog[]>;
}
