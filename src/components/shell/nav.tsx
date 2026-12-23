"use client";

import { cn } from "cn";
import { FolderIcon, LayoutListIcon, ReceiptTextIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Overview", icon: LayoutListIcon },
  { href: "/projects", label: "Projects", icon: FolderIcon },
  { href: "/expenses", label: "Expenses", icon: ReceiptTextIcon },
];

/** A sidebar list on wide screens, the bottom bar on phones. */
export function Nav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:h-(--bar) max-md:border-t max-md:bg-background max-md:pr-28 max-md:pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="flex flex-col gap-1 max-md:h-full max-md:flex-row max-md:gap-0">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const current = pathname === href;
          return (
            <li key={href} className="max-md:flex-1">
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 px-3 text-sm transition-[background-color] duration-150 ease-out hover:bg-muted max-md:h-full max-md:flex-col max-md:justify-center max-md:gap-1 max-md:px-1 max-md:text-xs",
                  current ? "font-medium text-primary" : "text-muted-foreground",
                )}
              >
                <Icon className="size-4 max-md:size-5" strokeWidth={current ? 2 : 1.5} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
