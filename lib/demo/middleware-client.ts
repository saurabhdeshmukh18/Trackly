// Demo client variant used inside Next.js middleware (request.cookies instead of next/headers).
import type { NextRequest } from "next/server";
import { DEMO_USER } from "./store";
import { DEMO_SESSION_COOKIE } from "./client";

export function createDemoMiddlewareClient(request: NextRequest) {
  return {
    auth: {
      async getUser() {
        const session = request.cookies.get(DEMO_SESSION_COOKIE)?.value;
        if (!session) return { data: { user: null }, error: null } as const;
        return {
          data: { user: { id: DEMO_USER.id, email: DEMO_USER.email } },
          error: null,
        } as const;
      },
    },
  };
}
