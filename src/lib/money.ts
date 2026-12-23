/** Money is always integer paise. Nothing here goes through a float. */

/** ₹99,99,99,999, the largest single amount the app accepts. */
export const MAX_AMOUNT = 99_99_99_999_00;

const UNITS: Record<string, number> = {
  "": 0,
  k: 3,
  l: 5,
  lac: 5,
  lakh: 5,
  lakhs: 5,
  cr: 7,
  crore: 7,
  crores: 7,
};

export type ParsedAmount = { ok: true; paise: number } | { ok: false; error: string };

type ParseOptions = { allowZero?: boolean; allowNegative?: boolean };

/** Reads "1,50,000", "₹2500.50", "50k", "1.5L" or "2cr" into paise. */
export function parseAmount(input: string, options: ParseOptions = {}): ParsedAmount {
  let text = input.replace(/[₹,\s]/g, "").toLowerCase();
  const negative = /^[-−]/.test(text);
  if (negative) text = text.slice(1);
  if (!text) return { ok: false, error: "Enter an amount." };
  if (negative && !options.allowNegative) {
    return { ok: false, error: "Enter an amount without a minus sign." };
  }

  const match = /^(\d*)(?:\.(\d*))?([a-z]*)$/.exec(text);
  const unit = match ? UNITS[match[3]] : undefined;
  if (!match || unit === undefined || (!match[1] && !match[2])) {
    return { ok: false, error: "Use numbers only, like 2500, 50k or 1.5L." };
  }

  // Shift the decimal point by moving digits, two extra places for paise.
  const fraction = (match[2] ?? "").replace(/0+$/, "");
  const shift = unit + 2;
  if (fraction.length > shift) return { ok: false, error: "Use at most two decimal places." };
  const digits = (match[1] + fraction.padEnd(shift, "0")).replace(/^0+(?=\d)/, "");
  if (digits.length > 15 || Number(digits) > MAX_AMOUNT) {
    return { ok: false, error: `Enter ${formatMoney(MAX_AMOUNT)} or less.` };
  }

  const paise = Number(digits);
  if (paise === 0 && !options.allowZero) {
    return { ok: false, error: "Enter an amount above zero." };
  }
  return { ok: true, paise: negative && paise !== 0 ? -paise : paise };
}

/** 150000 → "1,50,000" */
export function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const head = digits.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ",");
  return `${head},${digits.slice(-3)}`;
}

/** Plain figure without the rupee sign. Paise appear only when there are some. */
function formatDigits(paise: number): string {
  const absolute = Math.abs(paise);
  const rest = absolute % 100;
  const rupees = groupIndian(String((absolute - rest) / 100));
  return rest ? `${rupees}.${String(rest).padStart(2, "0")}` : rupees;
}

export function formatMoney(paise: number): string {
  return `${paise < 0 ? "−" : ""}₹${formatDigits(paise)}`;
}

export function formatSigned(paise: number, direction: "in" | "out"): string {
  return `${direction === "in" ? "+" : "−"}₹${formatDigits(paise)}`;
}

/** What an amount field shows for a stored value. */
export function toAmountInput(paise: number | null): string {
  if (paise === null) return "";
  return `${paise < 0 ? "-" : ""}${formatDigits(paise)}`;
}

/** Groups digits as they are typed. Leaves shorthand such as "1.5L" readable. */
export function formatAmountInput(raw: string): string {
  const cleaned = raw.replace(/[^\d.a-z-]/gi, "");
  const match = /^(-?)(\d*)(\.\d*)?([a-z]*)$/i.exec(cleaned);
  if (!match) return raw;
  const whole = match[2].replace(/^0+(?=\d)/, "");
  return `${match[1]}${groupIndian(whole)}${match[3] ?? ""}${match[4]}`;
}

/** Equal shares in whole rupees where possible. The last one takes the remainder, so they always add up. */
export function splitEqually(total: number, parts: number): number[] {
  const step = total % 100 === 0 ? 100 : 1;
  const share = Math.floor(total / parts / step) * step;
  return Array.from({ length: parts }, (_, i) =>
    i === parts - 1 ? total - share * (parts - 1) : share,
  );
}
