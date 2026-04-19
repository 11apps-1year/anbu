import type { ListPeopleQuery, Person, PersonRepository } from "@anbu/core";
import { getStorage } from "firebase-admin/storage";
import { getFirebaseAdminApp } from "./firebase-admin-app";

export class FirebaseStoragePersonRepository implements PersonRepository {
  async save(person: Person): Promise<Person> {
    const file = getBucket().file(personPath(person.userId, person.id));

    await file.save(JSON.stringify(person, null, 2), {
      contentType: "application/json",
      resumable: false,
      metadata: {
        cacheControl: "private, max-age=0, no-cache"
      }
    });

    return person;
  }

  async findById(userId: string, id: string): Promise<Person | null> {
    const file = getBucket().file(personPath(userId, id));
    const [exists] = await file.exists();

    if (!exists) {
      return null;
    }

    const [body] = await file.download();
    return JSON.parse(body.toString("utf8")) as Person;
  }

  async listByUser(query: ListPeopleQuery): Promise<Person[]> {
    const [files] = await getBucket().getFiles({
      prefix: peoplePrefix(query.userId),
      maxResults: query.limit ?? 100
    });

    const people = await Promise.all(
      files
        .filter((file) => file.name.endsWith(".json"))
        .map(async (file) => {
          const [body] = await file.download();
          return JSON.parse(body.toString("utf8")) as Person;
        })
    );

    return people.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)).slice(0, query.limit ?? 100);
  }
}

function getBucket() {
  return getStorage(getFirebaseAdminApp()).bucket();
}

function peoplePrefix(userId: string): string {
  return `people/${encodeURIComponent(userId)}/`;
}

function personPath(userId: string, personId: string): string {
  return `${peoplePrefix(userId)}${personId}.json`;
}
