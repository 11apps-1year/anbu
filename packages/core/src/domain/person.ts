export type RelationshipType = "family" | "friend" | "colleague" | "acquaintance" | "other";

export type ContactMethod = {
  type: string;
  value: string;
};

export type ImportantDate = {
  label: string;
  date: string;
};

export type Person = {
  id: string;
  userId: string;
  name: string;
  relationshipType: RelationshipType;
  contactMethods: ContactMethod[];
  tags: string[];
  notes?: string;
  context?: string;
  interests: string[];
  importantDates: ImportantDate[];
  checkInCadenceDays?: number;
  createdAt: string;
  updatedAt: string;
};

export type NewPerson = {
  userId: string;
  name: string;
  relationshipType: RelationshipType;
  contactMethods?: ContactMethod[];
  tags?: string[];
  notes?: string;
  context?: string;
  interests?: string[];
  importantDates?: ImportantDate[];
  checkInCadenceDays?: number;
};

export function createPerson(input: NewPerson, now = new Date()): Person {
  const name = input.name.trim();

  if (!name) {
    throw new Error("Person name is required.");
  }

  const timestamp = now.toISOString();

  return {
    id: crypto.randomUUID(),
    userId: input.userId,
    name,
    relationshipType: input.relationshipType,
    contactMethods: normalizeContactMethods(input.contactMethods ?? []),
    tags: normalizeTextList(input.tags ?? []),
    notes: normalizeOptionalText(input.notes),
    context: normalizeOptionalText(input.context),
    interests: normalizeTextList(input.interests ?? []),
    importantDates: normalizeImportantDates(input.importantDates ?? []),
    checkInCadenceDays: normalizeCadence(input.checkInCadenceDays),
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function updatePerson(existing: Person, input: Partial<NewPerson>, now = new Date()): Person {
  const name = input.name === undefined ? existing.name : input.name.trim();

  if (!name) {
    throw new Error("Person name is required.");
  }

  return {
    ...existing,
    name,
    relationshipType: input.relationshipType ?? existing.relationshipType,
    contactMethods: input.contactMethods === undefined ? existing.contactMethods : normalizeContactMethods(input.contactMethods),
    tags: input.tags === undefined ? existing.tags : normalizeTextList(input.tags),
    notes: input.notes === undefined ? existing.notes : normalizeOptionalText(input.notes),
    context: input.context === undefined ? existing.context : normalizeOptionalText(input.context),
    interests: input.interests === undefined ? existing.interests : normalizeTextList(input.interests),
    importantDates: input.importantDates === undefined ? existing.importantDates : normalizeImportantDates(input.importantDates),
    checkInCadenceDays: input.checkInCadenceDays === undefined ? existing.checkInCadenceDays : normalizeCadence(input.checkInCadenceDays),
    updatedAt: now.toISOString()
  };
}

export function normalizeTextList(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

export function normalizeOptionalText(value?: string): string | undefined {
  const normalized = value?.trim();
  return normalized ? normalized : undefined;
}

function normalizeContactMethods(methods: ContactMethod[]): ContactMethod[] {
  return methods
    .map((method) => ({
      type: method.type.trim(),
      value: method.value.trim()
    }))
    .filter((method) => method.type.length > 0 && method.value.length > 0);
}

function normalizeImportantDates(dates: ImportantDate[]): ImportantDate[] {
  return dates
    .map((date) => ({
      label: date.label.trim(),
      date: date.date.trim()
    }))
    .filter((date) => date.label.length > 0 && date.date.length > 0);
}

function normalizeCadence(value?: number): number | undefined {
  if (value === undefined || Number.isNaN(value)) {
    return undefined;
  }

  return Math.max(1, Math.round(value));
}
