import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/types";
import { isDemoMode } from "@/lib/demo/flag";
import { createDemoClient } from "@/lib/demo/client";

type CookieToSet = { name: string; value: string; options?: CookieOptions };

export async function createClient() {
  if (isDemoMode()) {
    return createDemoClient() as unknown as ReturnType<
      typeof createServerClient<Database>
    >;
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component; safe to ignore when middleware refreshes the session.
          }
        },
      },
    }
  );
}
