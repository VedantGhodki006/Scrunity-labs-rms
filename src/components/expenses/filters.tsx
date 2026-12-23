"use client";

import { SearchIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GENERAL, useProjectOptions } from "@/components/composer/pickers";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/** One search field and one filter, both kept in the address. */
export function Filters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filter = params.get("filter") ?? "all";
  const search = params.get("q") ?? "";
  const options = useProjectOptions(filter, { done: true });

  const [text, setText] = useState(search);
  /** What the address held when `text` was last in step with it, to notice the back button. */
  const [known, setKnown] = useState(search);
  if (search !== known) {
    setKnown(search);
    if (search !== text.trim()) setText(search);
  }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function apply(key: "q" | "filter", value: string) {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("after");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const label = filter === GENERAL ? "General" : (options.find((o) => o.value === filter)?.label ?? "All expenses");
  return (
    <div className="flex gap-2 max-md:flex-col">
      <div className="relative flex-1">
        <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search expenses"
          placeholder="Search expenses"
          autoComplete="off"
          maxLength={100}
          value={text}
          onChange={(event) => {
            const { value } = event.target;
            setText(value);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => apply("q", value.trim()), 250);
          }}
          className="pl-9"
        />
      </div>
      <Select value={filter} onValueChange={(next) => apply("filter", !next || next === "all" ? "" : next)}>
        <SelectTrigger aria-label="Show" className="md:w-56">
          <SelectValue>{label}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All expenses</SelectItem>
          <SelectItem value={GENERAL}>General</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
              <span className="text-muted-foreground"> · {option.client}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
