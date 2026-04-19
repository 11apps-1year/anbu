import type { ListPeopleQuery, Person, PersonRepository, RelationshipType } from "@anbu/core";
import { getSQLiteDatabase } from "./sqlite-database";

type PersonRow = {
  id: string;
  user_id: string;
  name: string;
  relationship_type: RelationshipType;
  contact_methods_json: string;
  tags_json: string;
  notes: string | null;
  context: string | null;
  interests_json: string;
  important_dates_json: string;
  check_in_cadence_days: number | null;
  created_at: string;
  updated_at: string;
};

export class SQLitePersonRepository implements PersonRepository {
  constructor(private readonly databasePath = process.env.SQLITE_DATABASE_PATH ?? "data/anbu.local.db") {}

  async save(person: Person): Promise<Person> {
    getSQLiteDatabase(this.databasePath)
      .prepare(
        `insert into people (
          id,
          user_id,
          name,
          relationship_type,
          contact_methods_json,
          tags_json,
          notes,
          context,
          interests_json,
          important_dates_json,
          check_in_cadence_days,
          created_at,
          updated_at
        ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        on conflict(id) do update set
          name = excluded.name,
          relationship_type = excluded.relationship_type,
          contact_methods_json = excluded.contact_methods_json,
          tags_json = excluded.tags_json,
          notes = excluded.notes,
          context = excluded.context,
          interests_json = excluded.interests_json,
          important_dates_json = excluded.important_dates_json,
          check_in_cadence_days = excluded.check_in_cadence_days,
          updated_at = excluded.updated_at`
      )
      .run(
        person.id,
        person.userId,
        person.name,
        person.relationshipType,
        JSON.stringify(person.contactMethods),
        JSON.stringify(person.tags),
        person.notes ?? null,
        person.context ?? null,
        JSON.stringify(person.interests),
        JSON.stringify(person.importantDates),
        person.checkInCadenceDays ?? null,
        person.createdAt,
        person.updatedAt
      );

    return person;
  }

  async findById(userId: string, id: string): Promise<Person | null> {
    const row = getSQLiteDatabase(this.databasePath)
      .prepare(
        `select
          id,
          user_id,
          name,
          relationship_type,
          contact_methods_json,
          tags_json,
          notes,
          context,
          interests_json,
          important_dates_json,
          check_in_cadence_days,
          created_at,
          updated_at
        from people
        where user_id = ? and id = ?`
      )
      .get(userId, id) as PersonRow | undefined;

    return row ? rowToPerson(row) : null;
  }

  async listByUser(query: ListPeopleQuery): Promise<Person[]> {
    const rows = getSQLiteDatabase(this.databasePath)
      .prepare(
        `select
          id,
          user_id,
          name,
          relationship_type,
          contact_methods_json,
          tags_json,
          notes,
          context,
          interests_json,
          important_dates_json,
          check_in_cadence_days,
          created_at,
          updated_at
        from people
        where user_id = ?
        order by updated_at desc, name asc
        limit ?`
      )
      .all(query.userId, query.limit ?? 100) as PersonRow[];

    return rows.map(rowToPerson);
  }
}

function rowToPerson(row: PersonRow): Person {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    relationshipType: row.relationship_type,
    contactMethods: JSON.parse(row.contact_methods_json) as Person["contactMethods"],
    tags: JSON.parse(row.tags_json) as string[],
    notes: row.notes ?? undefined,
    context: row.context ?? undefined,
    interests: JSON.parse(row.interests_json) as string[],
    importantDates: JSON.parse(row.important_dates_json) as Person["importantDates"],
    checkInCadenceDays: row.check_in_cadence_days ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
