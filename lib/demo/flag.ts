// Demo mode is active when there's no real Supabase URL configured.
// Either the env var is missing, or it still points at the placeholder
// from .env.example.
export function isDemoMode(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "1") return true;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return true;
  if (url.includes("your-project.supabase.co")) return true;
  return false;
}
