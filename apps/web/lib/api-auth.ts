import { NextRequest } from "next/server";
import { authMode, authTokenVerifier } from "@/lib/server-deps";

export async function authenticate(request: NextRequest) {
  if (authMode === "mock") {
    const username = request.headers.get("x-mock-username")?.trim();

    if (!username) {
      return null;
    }

    return {
      id: username,
      displayName: username
    };
  }

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return null;
  }

  try {
    return await authTokenVerifier.verifyIdToken(token);
  } catch {
    return null;
  }
}
