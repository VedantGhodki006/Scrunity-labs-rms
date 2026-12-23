"use client";

import { EllipsisIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Field, FormError } from "@/components/common/field";
import { SubmitButton } from "@/components/common/submit-button";
import { useSubmit } from "@/components/common/use-submit";
import { useVisible } from "@/components/common/use-visible";
import { attempt } from "@/components/shell/ledger-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { Client } from "@/lib/types";
import { archiveClient, renameClient, restoreClient } from "@/server/actions/projects";

export function ClientMenu({ client }: { client: Client }) {
  const [renaming, setRenaming] = useState(false);
  const visible = useVisible();

  async function archive() {
    const result = await attempt(() => archiveClient({ id: client.id }));
    if (!result.ok) return toast.error(result.error);
    toast(`${client.name} archived, with its projects`, {
      duration: 10_000,
      action: {
        label: "Undo",
        onClick: async () => {
          const undone = await attempt(() => restoreClient({ id: client.id }));
          if (!undone.ok) toast.error(undone.error);
        },
      },
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="-my-2.5" aria-label={`Options for ${client.name}`} />}>
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setRenaming(true)}>Rename client</DropdownMenuItem>
          <DropdownMenuItem onClick={archive}>Archive client</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={renaming && visible} onOpenChange={setRenaming}>
        <DialogContent className="max-w-sm">
          <DialogHeader title="Rename client" />
          <RenameForm client={client} onDone={() => setRenaming(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function RenameForm({ client, onDone }: { client: Client; onDone: () => void }) {
  const [name, setName] = useState(client.name);
  const [missing, setMissing] = useState(false);
  const { pending, error, submit } = useSubmit();
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setMissing(!name.trim());
        if (name.trim()) submit(() => renameClient({ id: client.id, name }), onDone);
      }}
    >
      <Field label="Client name" error={missing ? "Enter a client name." : undefined}>
        {(control) => (
          <Input {...control} autoComplete="off" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        )}
      </Field>
      <FormError>{error}</FormError>
      <SubmitButton state={pending ? "busy" : "idle"} className="w-full">
        Save
      </SubmitButton>
    </form>
  );
}
