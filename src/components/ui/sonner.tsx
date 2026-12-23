"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = (props: ToasterProps) => (
  <Sonner
    theme="light"
    position="bottom-center"
    offset={24}
    mobileOffset={{ bottom: "calc(var(--bar) + 12px)", left: 12, right: 12 }}
    toastOptions={{
      unstyled: true,
      classNames: {
        toast:
          "flex w-(--width) items-center gap-3 rounded-panel bg-popover py-2 pr-2 pl-4 font-sans text-sm text-popover-foreground shadow-float max-md:w-full",
        content: "min-w-0 flex-1 py-1.5",
        title: "text-pretty",
        description: "text-muted-foreground",
        icon: "hidden",
        actionButton:
          "h-9 shrink-0 px-3 mono-label text-primary hover:bg-muted max-md:h-11",
        cancelButton:
          "h-9 shrink-0 px-3 mono-label hover:bg-muted max-md:h-11",
      },
    }}
    {...props}
  />
)

export { Toaster }
