import type { ContactLog, ContactLogRepository, ListContactLogsQuery } from "@anbu/core";
import { getStorage } from "firebase-admin/storage";
import { getFirebaseAdminApp } from "./firebase-admin-app";

export class FirebaseStorageContactLogRepository implements ContactLogRepository {
  async save(log: ContactLog): Promise<ContactLog> {
    const file = getBucket().file(logPath(log.userId, log.id));

    await file.save(JSON.stringify(log, null, 2), {
      contentType: "application/json",
      resumable: false,
      metadata: {
        cacheControl: "private, max-age=0, no-cache"
      }
    });

    return log;
  }

  async listByUser(query: ListContactLogsQuery): Promise<ContactLog[]> {
    const [files] = await getBucket().getFiles({
      prefix: logsPrefix(query.userId),
      maxResults: query.limit ?? 1000
    });

    const logs = await Promise.all(
      files
        .filter((file) => file.name.endsWith(".json"))
        .map(async (file) => {
          const [body] = await file.download();
          return JSON.parse(body.toString("utf8")) as ContactLog;
        })
    );

    return logs
      .filter((log) => !query.personId || log.personId === query.personId)
      .sort((left, right) => right.contactedAt.localeCompare(left.contactedAt))
      .slice(0, query.limit ?? 30);
  }
}

function getBucket() {
  return getStorage(getFirebaseAdminApp()).bucket();
}

function logsPrefix(userId: string): string {
  return `contact-logs/${encodeURIComponent(userId)}/`;
}

function logPath(userId: string, logId: string): string {
  return `${logsPrefix(userId)}${logId}.json`;
}
