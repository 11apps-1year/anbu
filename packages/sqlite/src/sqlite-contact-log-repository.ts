import type { ContactChannel, ContactLog, ContactLogRepository, ListContactLogsQuery } from "@anbu/core";
import { getSQLiteDatabase } from "./sqlite-database";

type ContactLogRow = {
  id: string;
  user_id: string;
  person_id: string;
  contacted_at: string;
  channel: ContactChannel;
  summary: string;
  next_action: string | null;
  created_at: string;
};

export class SQLiteContactLogRepository implements ContactLogRepository {
  constructor(private readonly databasePath = process.env.SQLITE_DATABASE_PATH ?? "data/anbu.local.db") {}

  async save(log: ContactLog): Promise<ContactLog> {
    getSQLiteDatabase(this.databasePath)
      .prepare(
        `insert into contact_logs (
          id,
          user_id,
          person_id,
          contacted_at,
          channel,
          summary,
          next_action,
          created_at
        ) values (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(log.id, log.userId, log.personId, log.contactedAt, log.channel, log.summary, log.nextAction ?? null, log.createdAt);

    return log;
  }

  async listByUser(query: ListContactLogsQuery): Promise<ContactLog[]> {
    const rows = query.personId
      ? (getSQLiteDatabase(this.databasePath)
          .prepare(
            `select
              id,
              user_id,
              person_id,
              contacted_at,
              channel,
              summary,
              next_action,
              created_at
            from contact_logs
            where user_id = ? and person_id = ?
            order by contacted_at desc, created_at desc
            limit ?`
          )
          .all(query.userId, query.personId, query.limit ?? 30) as ContactLogRow[])
      : (getSQLiteDatabase(this.databasePath)
          .prepare(
            `select
              id,
              user_id,
              person_id,
              contacted_at,
              channel,
              summary,
              next_action,
              created_at
            from contact_logs
            where user_id = ?
            order by contacted_at desc, created_at desc
            limit ?`
          )
          .all(query.userId, query.limit ?? 30) as ContactLogRow[]);

    return rows.map(rowToContactLog);
  }
}

function rowToContactLog(row: ContactLogRow): ContactLog {
  return {
    id: row.id,
    userId: row.user_id,
    personId: row.person_id,
    contactedAt: row.contacted_at,
    channel: row.channel,
    summary: row.summary,
    nextAction: row.next_action ?? undefined,
    createdAt: row.created_at
  };
}
