import { NextRequest, NextResponse } from "next/server";
import { authenticate } from "@/lib/api-auth";
import { listDueCheckInsUseCase } from "@/lib/server-deps";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const user = await authenticate(request);

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = Number(request.nextUrl.searchParams.get("limit") ?? 30);
  const includeUpcoming = request.nextUrl.searchParams.get("includeUpcoming") === "true";
  const checkIns = await listDueCheckInsUseCase.execute({ userId: user.id, limit, includeUpcoming });

  return NextResponse.json({ checkIns });
}
