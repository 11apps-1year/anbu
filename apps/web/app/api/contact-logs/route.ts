import type { ContactChannel } from "@anbu/core";
import { NextRequest, NextResponse } from "next/server";
import { authenticate } from "@/lib/api-auth";
import { listContactLogsUseCase, recordContactUseCase } from "@/lib/server-deps";

export const runtime = "nodejs";

const contactChannels: ContactChannel[] = ["in_person", "phone", "message", "email", "video", "other"];

export async function GET(request: NextRequest) {
  const user = await authenticate(request);

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = Number(request.nextUrl.searchParams.get("limit") ?? 30);
  const personId = request.nextUrl.searchParams.get("personId") ?? undefined;
  const contactLogs = await listContactLogsUseCase.execute({ userId: user.id, personId, limit });

  return NextResponse.json({ contactLogs });
}

export async function POST(request: NextRequest) {
  const user = await authenticate(request);

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as Partial<{
    personId: string;
    contactedAt: string;
    channel: ContactChannel;
    summary: string;
    nextAction: string;
  }>;

  if (!body.personId || !body.contactedAt || !body.channel || !contactChannels.includes(body.channel) || !body.summary) {
    return NextResponse.json({ error: "Invalid contact log payload" }, { status: 400 });
  }

  try {
    const contactLog = await recordContactUseCase.execute({
      userId: user.id,
      personId: body.personId,
      contactedAt: body.contactedAt,
      channel: body.channel,
      summary: body.summary,
      nextAction: body.nextAction
    });

    return NextResponse.json({ contactLog }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to record contact" }, { status: 400 });
  }
}
