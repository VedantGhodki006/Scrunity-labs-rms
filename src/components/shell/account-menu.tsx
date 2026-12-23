"use client";

import { ChevronsUpDownIcon, CircleUserIcon, KeyRoundIcon, LogOutIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import { ChangePassword } from "./change-password";
import { useLedger } from "./ledger-provider";

async function signOut() {
  const { error } = await authClient.signOut().catch(() => ({ error: true }));
  if (error) toast.error("Couldn’t sign out. Check your connection and try again.");
  // A full load, so nothing from this session stays in memory.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  else window.location.assign("/sign-in");
}

export function AccountMenu() {
  const { user } = useLedger();
  const [changing, setChanging] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Account: ${user.name}`}
          className="flex h-11 w-full min-w-0 cursor-default items-center gap-3 px-3 text-left text-sm transition-[background-color] duration-150 ease-out hover:bg-muted data-popup-open:bg-muted max-md:size-11 max-md:justify-center max-md:px-0"
        >
          <CircleUserIcon className="hidden size-5 text-muted-foreground max-md:block" strokeWidth={1.5} aria-hidden />
          <span className="min-w-0 flex-1 truncate max-md:hidden">{user.name}</span>
          <ChevronsUpDownIcon className="size-4 shrink-0 text-muted-foreground max-md:hidden" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56">
          <div className="border-b px-3 pt-2 pb-3">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
          <DropdownMenuItem className="mt-1" onClick={() => setChanging(true)}>
            <KeyRoundIcon className="size-4 text-muted-foreground" aria-hidden />
            Change password
          </DropdownMenuItem>
          <DropdownMenuItem onClick={signOut}>
            <LogOutIcon className="size-4 text-muted-foreground" aria-hidden />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ChangePassword open={changing} onOpenChange={setChanging} />
    </>
  );
}
