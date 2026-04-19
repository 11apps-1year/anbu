import { FirebaseAuthTokenVerifier, FirebaseStorageContactLogRepository, FirebaseStoragePersonRepository } from "@anbu/firebase-storage";
import { CreatePersonUseCase, ListContactLogsUseCase, ListDueCheckInsUseCase, ListPeopleUseCase, RecordContactUseCase } from "@anbu/core";
import { SQLiteContactLogRepository, SQLitePersonRepository } from "@anbu/sqlite";

export type AuthMode = "firebase" | "mock";
export type PersonRepositoryMode = "firebase-storage" | "sqlite";

const repositories = createRepositories();

export const authMode = getAuthMode();
export const authTokenVerifier = new FirebaseAuthTokenVerifier();
export const createPersonUseCase = new CreatePersonUseCase(repositories.people);
export const listPeopleUseCase = new ListPeopleUseCase(repositories.people);
export const recordContactUseCase = new RecordContactUseCase(repositories.people, repositories.contactLogs);
export const listContactLogsUseCase = new ListContactLogsUseCase(repositories.contactLogs);
export const listDueCheckInsUseCase = new ListDueCheckInsUseCase(repositories.people, repositories.contactLogs);

function createRepositories() {
  const mode = getPersonRepositoryMode();

  if (mode === "firebase-storage") {
    return {
      people: new FirebaseStoragePersonRepository(),
      contactLogs: new FirebaseStorageContactLogRepository()
    };
  }

  return {
    people: new SQLitePersonRepository(),
    contactLogs: new SQLiteContactLogRepository()
  };
}

function getAuthMode(): AuthMode {
  const configured = process.env.AUTH_MODE;

  if (configured === "firebase" || configured === "mock") {
    return configured;
  }

  return process.env.NODE_ENV === "production" ? "firebase" : "mock";
}

function getPersonRepositoryMode(): PersonRepositoryMode {
  const configured = process.env.PERSON_REPOSITORY;

  if (configured === "firebase-storage" || configured === "sqlite") {
    return configured;
  }

  return process.env.NODE_ENV === "production" ? "firebase-storage" : "sqlite";
}
