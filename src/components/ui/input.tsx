import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

/** Shared by every boxed control, so inputs, selects and the client picker line up. */
const controlClass =
  "h-10 w-full min-w-0 rounded-control border border-input bg-background px-3 text-base transition-[border-color] duration-150 ease-out placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-1 focus-visible:outline-offset-0 disabled:opacity-50 aria-invalid:border-destructive max-md:h-11 md:text-sm"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(controlClass, className)}
      {...props}
    />
  )
}

export { Input, controlClass }
