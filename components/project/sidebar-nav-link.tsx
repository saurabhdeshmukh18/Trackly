"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function SidebarNavLink({
  href,
  icon,
  exact = false,
  disabled = false,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  exact?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  if (disabled) {
    return (
      <span className="sidebar-item cursor-not-allowed opacity-50" aria-disabled="true">
        {icon}
        {children}
      </span>
    );
  }

  return (
    <Link
      href={href}
      className={cn("sidebar-item", active && "sidebar-item-active font-medium")}
    >
      {icon}
      {children}
    </Link>
  );
}
