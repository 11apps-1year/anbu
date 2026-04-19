import type { Person } from "../../domain/person";

export type ListPeopleQuery = {
  userId: string;
  limit?: number;
};

export interface PersonRepository {
  save(person: Person): Promise<Person>;
  findById(userId: string, id: string): Promise<Person | null>;
  listByUser(query: ListPeopleQuery): Promise<Person[]>;
}
