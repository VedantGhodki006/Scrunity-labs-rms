"use client";

import { Combobox } from "@base-ui/react/combobox";
import { cn } from "cn";
import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { controlClass } from "@/components/ui/input";
import { itemClass } from "@/components/ui/select";
import type { Client } from "@/lib/types";

export type ClientChoice = { id: string; name: string; isNew: boolean };

/** Type to search. A name that isn't there yet can be created on the spot. */
export function ClientPicker({
  clients,
  newClientId,
  value,
  onChange,
  ...control
}: {
  clients: Client[];
  newClientId: string;
  value: ClientChoice | null;
  onChange: (value: ClientChoice | null) => void;
  id: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
}) {
  const [query, setQuery] = useState(value?.name ?? "");
  const name = query.trim();
  // Right after choosing, the field holds the chosen name. Show everything then, not just that one.
  const search = name === value?.name ? "" : name.toLowerCase();
  const items: ClientChoice[] = clients
    .filter((c) => c.name.toLowerCase().includes(search))
    .map((c) => ({ id: c.id, name: c.name, isNew: false }));
  if (search && !clients.some((c) => c.name.toLowerCase() === search)) {
    items.push({ id: newClientId, name, isNew: true });
  }

  return (
    <Combobox.Root
      items={items}
      filter={null}
      autoHighlight
      value={value}
      onValueChange={onChange}
      inputValue={query}
      onInputValueChange={setQuery}
      itemToStringLabel={(client: ClientChoice) => client.name}
      isItemEqualToValue={(a: ClientChoice, b: ClientChoice) => a.id === b.id}
    >
      <Combobox.Input
        {...control}
        placeholder={clients.length ? "Search or add a client" : "Client name"}
        autoComplete="off"
        maxLength={120}
        className={controlClass}
      />
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={6} collisionPadding={12} className="isolate z-60 data-empty:hidden">
          <Combobox.Popup className="float-in max-h-[min(16rem,var(--available-height))] w-(--anchor-width) overflow-y-auto overscroll-contain rounded-panel bg-popover p-1 text-popover-foreground shadow-float outline-none data-empty:hidden">
            <Combobox.List>
              {(client: ClientChoice) => (
                <Combobox.Item key={client.id} value={client} className={cn(itemClass, "gap-2")}>
                  {client.isNew && <PlusIcon aria-hidden className="size-4 text-primary" />}
                  <span className="truncate">{client.isNew ? `Add “${client.name}”` : client.name}</span>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
