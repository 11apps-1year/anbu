import { createPerson, type NewPerson, type Person } from "../../domain/person";
import type { PersonRepository } from "../ports/person-repository";

export type CreatePersonCommand = NewPerson;

export class CreatePersonUseCase {
  constructor(private readonly people: PersonRepository) {}

  async execute(command: CreatePersonCommand): Promise<Person> {
    const person = createPerson(command);
    return this.people.save(person);
  }
}
