/** The motion table, in one place. */
export const MORPH = { type: "spring", duration: 0.45, bounce: 0 } as const;
export const SWAP = { type: "spring", duration: 0.3, bounce: 0 } as const;
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const FADE = { duration: 0.2, ease: EASE_OUT } as const;
export const FADE_OUT = { duration: 0.15, ease: EASE_OUT } as const;
export const INSTANT = { duration: 0 } as const;

/** A click from Enter or Space reports no pointer. Those open without animation. */
export const fromKeyboard = (event: { detail: number }) => event.detail === 0;
