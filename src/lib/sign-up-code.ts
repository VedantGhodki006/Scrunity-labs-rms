/** Shared by the sign-up form and the server, so both agree on the names. */
export const SIGN_UP_CODE_HEADER = "x-sign-up-code";

export const SIGN_UP_ERRORS = {
  closed: "SIGN_UP_CLOSED",
  wrongCode: "WRONG_SIGN_UP_CODE",
} as const;
