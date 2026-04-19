import type { Person } from "../../domain/person";
import type { PersonRepository } from "../ports/person-repository";

export type ListPeopleUseCaseQuery = {
  userId: string;
  limit?: number;
};

export class ListPeopleUseCase {
  constructor(private readonly people: PersonRepository) {}

  async execute(query: ListPeopleUseCaseQuery): Promise<Person[]> {
    return this.people.listByUser({
      userId: query.userId,
      limit: query.limit ?? 100
    });
  }
}
