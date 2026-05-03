import Link from "next/link";
import { LoginForm } from "./login-form";
import { isDemoMode } from "@/lib/demo/flag";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;
  const demo = isDemoMode();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Welcome back</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to your account to continue.
        </p>
      </div>
      {demo && (
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3.5 text-sm">
          <p className="font-medium text-foreground">Demo mode</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Sign in with{" "}
            <code className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-xs text-foreground">
              saurabh@project.com
            </code>{" "}
            /{" "}
            <code className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-xs text-foreground">
              12345678
            </code>
            . Data is stored in memory and resets on server restart.
          </p>
        </div>
      )}
      <LoginForm next={sp.next} demoMode={demo} />
      {!demo && (
        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-medium text-primary hover:underline">
            Sign up
          </Link>
        </p>
      )}
    </div>
  );
}
