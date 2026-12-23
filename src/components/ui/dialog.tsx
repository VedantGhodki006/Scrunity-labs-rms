"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"
import { XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

const Dialog = DialogPrimitive.Root

/** A centred dialog, or a sheet from the bottom edge on phones. */
function DialogContent({ className, children, ...props }: DialogPrimitive.Popup.Props) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop
        data-slot="dialog-overlay"
        className="fixed inset-0 z-50 bg-scrim transition-opacity duration-200 ease-out data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:opacity-0"
      />
      <DialogPrimitive.Viewport className="fixed inset-0 z-50 grid place-items-center p-4 max-md:items-end max-md:p-0">
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          className={cn(
            "float-in relative max-h-full w-full max-w-md overflow-y-auto overscroll-contain rounded-panel bg-popover p-6 text-sm text-popover-foreground shadow-float outline-none max-md:max-w-none max-md:rounded-b-none max-md:p-4 max-md:pb-[calc(1rem+env(safe-area-inset-bottom))]",
            className
          )}
          {...props}
        >
          {children}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Viewport>
    </DialogPrimitive.Portal>
  )
}

function DialogHeader({ title }: { title: string }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-4">
      <DialogPrimitive.Title className="text-lg font-medium tracking-tight">{title}</DialogPrimitive.Title>
      <DialogPrimitive.Close
        render={<Button variant="ghost" size="icon" className="-mr-2" aria-label="Close" />}
      >
        <XIcon />
      </DialogPrimitive.Close>
    </div>
  )
}

export { Dialog, DialogContent, DialogHeader }
