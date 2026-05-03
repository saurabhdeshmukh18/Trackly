import { CheckSquare2 } from "lucide-react";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex items-center justify-center bg-background p-6 lg:p-12">
        <div className="w-full max-w-sm space-y-7">
          <Link href="/" className="inline-flex items-center gap-2.5 font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <CheckSquare2 className="h-4 w-4" />
            </span>
            <span className="text-base text-foreground">Project Tracker</span>
          </Link>
          {children}
        </div>
      </div>
      <div className="relative hidden overflow-hidden lg:block bg-gradient-to-br from-[hsl(var(--sidebar))] to-[hsl(220_8%_18%)]">
        {/* Coral glow */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--primary)/0.3),transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,hsl(220_60%_45%/0.2),transparent_55%)]" />
        {/* Subtle grid */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(hsl(0 0% 100%) 1px, transparent 1px), linear-gradient(90deg, hsl(0 0% 100%) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        <div className="relative flex h-full flex-col justify-end p-12">
          <h2 className="text-3xl font-semibold leading-tight text-white">
            Plan, track, and ship work together.
          </h2>
          <p className="mt-3 max-w-sm text-sm text-white/60">
            A lightweight project tracker for small teams. Organize tasks on a
            board or list, assign work, comment, and label.
          </p>
        </div>
      </div>
    </div>
  );
}
