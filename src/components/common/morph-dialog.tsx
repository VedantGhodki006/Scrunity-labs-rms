"use client";

import { Dialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { memo, type ComponentProps, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { FADE, FADE_OUT, INSTANT, MORPH } from "@/lib/motion";

/** morph: grows out of the element with the same layoutId. fade: no origin on screen. instant: opened by keyboard. */
export type Entrance = "morph" | "fade" | "instant";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Return true to ignore a close request, e.g. while another dialog is on top. */
  shouldStayOpen?: () => boolean;
  entrance: Entrance;
  layoutId: string;
  radius: string;
  className: string;
  /** Lifts it over another open dialog. */
  onTop?: boolean;
  children: ReactNode;
  /** Finds the element to focus once closed. Without one, focus goes back to where it was. */
  returnTo: () => HTMLElement | null;
} & Pick<Dialog.Popup.Props, "initialFocus" | "id">;

/** What Base UI hands to a rendered part, minus the handlers whose types clash with Motion's. */
type PartProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration"
> & { ref?: Ref<HTMLDivElement> };

function Scrim({ part, instant, onTop }: { part: PartProps; instant: boolean; onTop: boolean }) {
  const present = useIsPresent();
  return (
    <motion.div
      {...part}
      hidden={false}
      className={cn("fixed inset-0 bg-scrim", onTop ? "z-50" : "z-40")}
      style={{ ...part.style, pointerEvents: present ? "auto" : "none" }}
      initial={instant ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: instant ? INSTANT : FADE_OUT }}
      transition={FADE}
    />
  );
}

/**
 * Held still once it starts closing. Base UI renders again as the dialog winds down,
 * and Motion takes a render without a layout change to mean the exit is over.
 */
const MorphSurface = memo(
  function MorphSurface({
    part,
    present,
    layoutId,
    radius,
  }: {
    part: PartProps;
    present: boolean;
    layoutId: string;
    radius: string;
  }) {
    return (
      <motion.div
        {...part}
        hidden={false}
        layoutId={layoutId}
        // Must never equal the origin's value, or Motion won't link the two.
        layoutDependency={present ? "surface-open" : "surface-closing"}
        animate={{ borderRadius: radius }}
        transition={MORPH}
      />
    );
  },
  (previous, next) => !previous.present && !next.present,
);

function Surface({
  part,
  entrance,
  layoutId,
  radius,
}: {
  part: PartProps;
  entrance: Entrance;
  layoutId: string;
  radius: string;
}) {
  const reduced = useReducedMotion();
  const present = useIsPresent();
  const morph = entrance === "morph" && !reduced;
  const style = {
    // While it shrinks away, clicks belong to whatever is underneath.
    ...part.style,
    pointerEvents: present ? ("auto" as const) : ("none" as const),
  };

  if (morph) {
    return <MorphSurface part={{ ...part, style }} present={present} layoutId={layoutId} radius={radius} />;
  }
  const instant = entrance === "instant";
  const rest = reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 };
  return (
    <motion.div
      {...part}
      hidden={false}
      style={{ ...style, borderRadius: radius }}
      initial={instant ? false : rest}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ ...(instant ? { opacity: 0 } : rest), transition: instant ? INSTANT : FADE_OUT }}
      transition={instant ? INSTANT : FADE}
    />
  );
}

/**
 * A real dialog (focus trapped, Escape closes, focus returns) whose surface is driven by Motion.
 * AnimatePresence keeps it on screen while it closes, so opening can be reversed at any point.
 */
export function MorphDialog({
  open,
  onClose,
  shouldStayOpen,
  entrance,
  layoutId,
  radius,
  className,
  children,
  onTop = false,
  returnTo,
  ...popup
}: Props) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next, details) => {
        if (next) return;
        if (shouldStayOpen?.()) details.cancel();
        else onClose();
      }}
    >
      {/* The portal is always there, so the surface mounts in the same commit as the click.
          Motion only links it to the element it grows from when that is true. */}
      <Dialog.Portal keepMounted>
        <AnimatePresence>
          {open && (
            <Dialog.Backdrop
              key={`${layoutId}-backdrop`}
              render={(part) => <Scrim part={part as PartProps} instant={entrance === "instant"} onTop={onTop} />}
            />
          )}
          {open && (
            <Dialog.Popup
              key={layoutId}
              {...popup}
              finalFocus={() => {
                const target = returnTo();
                if (target && entrance === "morph") returnQuietly(target);
                return target ?? true;
              }}
              className={cn(
                "fixed overflow-hidden bg-popover text-popover-foreground shadow-float outline-none",
                onTop ? "z-50" : "z-40",
                className,
              )}
              render={(part) => (
                <Surface part={part as PartProps} entrance={entrance} layoutId={layoutId} radius={radius} />
              )}
            >
              {children}
            </Dialog.Popup>
          )}
        </AnimatePresence>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The focus ring would be stretched along with a surface on its way back, so it waits for the end. */
function returnQuietly(target: HTMLElement) {
  target.dataset.returning = "";
  setTimeout(() => delete target.dataset.returning, MORPH.duration * 1000);
}

/** Contents fade over the moving surface, and keep their size while it stretches. */
export function MorphContent({
  entrance,
  ...props
}: { entrance: Entrance } & ComponentProps<typeof motion.div>) {
  const morph = entrance === "morph";
  const present = useIsPresent();
  return (
    <motion.div
      layout={morph ? "position" : false}
      layoutDependency={present}
      initial={morph ? { opacity: 0 } : false}
      animate={{ opacity: 1, transition: { ...FADE, delay: 0.08 } }}
      exit={morph ? { opacity: 0, transition: FADE_OUT } : undefined}
      transition={MORPH}
      {...props}
    />
  );
}
