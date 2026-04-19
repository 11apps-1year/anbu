import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

let database: DatabaseSync | undefined;

export function getSQLiteDatabase(databasePath = process.env.SQLITE_DATABASE_PATH ?? "data/anbu.local.db"): DatabaseSync {
  if (database) {
    return database;
  }

  const absolutePath = isAbsolute(databasePath) ? databasePath : join(/*turbopackIgnore: true*/ process.cwd(), databasePath);
  mkdirSync(dirname(absolutePath), { recursive: true });

  database = new DatabaseSync(absolutePath);
  database.exec(`
    create table if not exists people (
      id text primary key,
      user_id text not null,
      name text not null,
      relationship_type text not null,
      contact_methods_json text not null,
      tags_json text not null,
      notes text,
      context text,
      interests_json text not null,
      important_dates_json text not null,
      check_in_cadence_days integer,
      created_at text not null,
      updated_at text not null
    );

    create index if not exists idx_people_user_updated_at
      on people (user_id, updated_at desc);

    create table if not exists contact_logs (
      id text primary key,
      user_id text not null,
      person_id text not null,
      contacted_at text not null,
      channel text not null,
      summary text not null,
      next_action text,
      created_at text not null
    );

    create index if not exists idx_contact_logs_user_contacted_at
      on contact_logs (user_id, contacted_at desc);

    create index if not exists idx_contact_logs_user_person
      on contact_logs (user_id, person_id, contacted_at desc);
  `);

  return database;
}
