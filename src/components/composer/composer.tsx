"use client";

import { motion } from "motion/react";
import { useRef } from "react";
import { MorphContent, MorphDialog } from "@/components/common/morph-dialog";
import { SWAP } from "@/lib/motion";
import { ADD_BUTTON, composerLayoutId, useComposer, type Request } from "./composer-context";
import { EntryForm } from "./entry-form";
import { useKeyboardInset } from "./use-keyboard-inset";
import { useMeasuredHeight } from "./use-measured-height";

export function Composer() {
  const { request, close } = useComposer();
  const amount = useRef<HTMLInputElement>(null);

  return (
    <MorphDialog
      open={request !== null}
      onClose={close}
      entrance={request?.entrance ?? "fade"}
      layoutId={composerLayoutId(request?.source ?? ADD_BUTTON)}
      radius="12px"
      initialFocus={amount}
      returnTo={() => document.querySelector(`[data-composer-source="${request?.source ?? ADD_BUTTON}"]`)}
      onTop
      className="right-6 bottom-6 w-104 max-md:inset-x-0 max-md:bottom-0 max-md:w-auto"
    >
      {request && <ComposerBody request={request} amountRef={amount} />}
    </MorphDialog>
  );
}

function ComposerBody({
  request,
  amountRef,
}: {
  request: Request;
  amountRef: React.RefObject<HTMLInputElement | null>;
}) {
  const [content, height] = useMeasuredHeight();
  const keyboard = useKeyboardInset();
  return (
    <MorphContent entrance={request.entrance}>
      <motion.div
        initial={false}
        animate={{ height: height ?? "auto" }}
        transition={SWAP}
        className="max-h-[calc(100dvh-3rem)] overflow-y-auto overscroll-contain"
        style={{ marginBottom: keyboard }}
      >
        <div ref={content}>
          <EntryForm request={request} amountRef={amountRef} />
        </div>
      </motion.div>
    </MorphContent>
  );
}
