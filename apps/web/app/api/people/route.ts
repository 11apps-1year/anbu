import type { ContactMethod, ImportantDate, RelationshipType } from "@anbu/core";
import { NextRequest, NextResponse } from "next/server";
import { authenticate } from "@/lib/api-auth";
import { createPersonUseCase, listPeopleUseCase } from "@/lib/server-deps";

export const runtime = "nodejs";

const relationshipTypes: RelationshipType[] = ["family", "friend", "colleague", "acquaintance", "other"];

export async function GET(request: NextRequest) {
  const user = await authenticate(request);

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = Number(request.nextUrl.searchParams.get("limit") ?? 100);
  const people = await listPeopleUseCase.execute({ userId: user.id, limit });

  return NextResponse.json({ people });
}

export async function POST(request: NextRequest) {
  const user = await authenticate(request);

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as Partial<{
    name: string;
    relationshipType: RelationshipType;
    contactMethods: ContactMethod[];
    tags: string[];
    notes: string;
    context: string;
    interests: string[];
    importantDates: ImportantDate[];
    checkInCadenceDays: number;
  }>;

  if (!body.name || !body.relationshipType || !relationshipTypes.includes(body.relationshipType)) {
    return NextResponse.json({ error: "Invalid person payload" }, { status: 400 });
  }

  const person = await createPersonUseCase.execute({
    userId: user.id,
    name: body.name,
    relationshipType: body.relationshipType,
    contactMethods: Array.isArray(body.contactMethods) ? body.contactMethods : [],
    tags: Array.isArray(body.tags) ? body.tags : [],
    notes: body.notes,
    context: body.context,
    interests: Array.isArray(body.interests) ? body.interests : [],
    importantDates: Array.isArray(body.importantDates) ? body.importantDates : [],
    checkInCadenceDays: body.checkInCadenceDays
  });

  return NextResponse.json({ person }, { status: 201 });
}
