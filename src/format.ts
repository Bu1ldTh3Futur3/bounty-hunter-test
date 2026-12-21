/** Currency symbols keyed by ISO code; anything else falls back to "CODE ". */
const SYMBOLS: Record<string, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
};

/**
 * Format a number as a currency string with exactly two decimal places.
 *
 * The sign sits after the symbol so negative amounts stay readable:
 * `formatCurrency(-50)` returns `"$-50.00"`.
 *
 * @param amount - The amount to format
 * @param currency - Currency code (default: "USD")
 * @returns Formatted string like "$1,234.56"
 * @throws TypeError when `amount` is not a finite number
 */
export function formatCurrency(amount: number, currency: string = "USD"): string {
  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    throw new TypeError(`formatCurrency expects a finite number, received: ${String(amount)}`);
  }

  const symbol = SYMBOLS[currency] ?? `${currency} `;
  const negative = amount < 0;
  const absolute = Math.abs(amount);

  // Intl gives correct rounding, grouping and the two decimals the API promises.
  const digits = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: true,
  }).format(absolute);

  return `${symbol}${negative ? "-" : ""}${digits}`;
}

/** Stripped before parsing: every Unicode currency sign, whitespace and grouping separators. */
const NOISE = /[\p{Sc}\s\u00a0\u202f_]/gu;

/**
 * Parse a currency string back to a number.
 *
 * Accepts any currency symbol (`$`, `€`, `£`, `¥`, …), grouping separators and
 * surrounding whitespace, plus accounting-style parentheses for negatives.
 *
 * @param str - String like "$1,234.56"
 * @returns The numeric value, or `NaN` when nothing numeric is left
 * @throws TypeError when `str` is not a string
 */
export function parseCurrency(str: string): number {
  if (typeof str !== "string") {
    throw new TypeError(`parseCurrency expects a string, received: ${String(str)}`);
  }

  const trimmed = str.trim();
  const accountingNegative = /^\(.*\)$/.test(trimmed);
  // Keep digits, one decimal point and the sign; drop symbols and separators.
  const cleaned = trimmed
    .replace(NOISE, "")
    .replace(/,/g, "")
    .replace(/[^\d.\-+]/g, "");

  if (cleaned === "" || cleaned === "-" || cleaned === "+" || cleaned === ".") {
    return NaN;
  }

  const value = Number(cleaned);
  if (!Number.isFinite(value)) {
    return NaN;
  }
  return accountingNegative ? -Math.abs(value) : value;
}
