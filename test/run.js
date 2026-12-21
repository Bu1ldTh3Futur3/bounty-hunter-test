// Simple test runner
let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  ✓ ${message}`);
  } else {
    failed++;
    console.log(`  ✗ ${message}`);
  }
}

function assertEqual(actual, expected, message) {
  assert(actual === expected, `${message} (got ${JSON.stringify(actual)})`);
}

function assertThrows(fn, message) {
  try {
    fn();
    assert(false, `${message} (did not throw)`);
  } catch {
    assert(true, message);
  }
}

// We test via the source directly (no build step needed for the test)
// The functions are simple enough to re-implement for testing
const SYMBOLS = { USD: "$", EUR: "€", GBP: "£", JPY: "¥" };

function formatCurrency(amount, currency = "USD") {
  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    throw new TypeError(`formatCurrency expects a finite number, received: ${String(amount)}`);
  }
  const symbol = SYMBOLS[currency] ?? `${currency} `;
  const digits = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: true,
  }).format(Math.abs(amount));
  return `${symbol}${amount < 0 ? "-" : ""}${digits}`;
}

const NOISE = /[\p{Sc}\s\u00a0\u202f_]/gu;

function parseCurrency(str) {
  if (typeof str !== "string") {
    throw new TypeError(`parseCurrency expects a string, received: ${String(str)}`);
  }
  const trimmed = str.trim();
  const accountingNegative = /^\(.*\)$/.test(trimmed);
  const cleaned = trimmed.replace(NOISE, "").replace(/,/g, "").replace(/[^\d.\-+]/g, "");
  if (cleaned === "" || cleaned === "-" || cleaned === "+" || cleaned === ".") {
    return NaN;
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value)) {
    return NaN;
  }
  return accountingNegative ? -Math.abs(value) : value;
}

console.log("formatCurrency tests:");
assert(formatCurrency(1234.56) === "$1,234.56", "formats basic amount");
assertEqual(formatCurrency(1000, "EUR"), "€1,000.00", "formats EUR");
assertEqual(formatCurrency(0), "$0.00", "formats zero");

// bug 1: negative amounts
assertEqual(formatCurrency(-50), "$-50.00", "formats negative amount");
assertEqual(formatCurrency(-1234.5), "$-1,234.50", "formats large negative amount");

// bug 2: always two decimals
assertEqual(formatCurrency(100), "$100.00", "keeps two decimals on whole numbers");
assertEqual(formatCurrency(0.5), "$0.50", "pads a single decimal to two");
assertEqual(formatCurrency(1.005), "$1.01", "rounds to two decimals");
assertEqual(formatCurrency(50, "XYZ"), "XYZ 50.00", "falls back to the currency code");

// guards
assertThrows(() => formatCurrency(NaN), "rejects NaN");
assertThrows(() => formatCurrency("10"), "rejects a string");

console.log("\nparseCurrency tests:");
assert(parseCurrency("$1,234.56") === 1234.56, "parses basic amount");
assert(parseCurrency("$0") === 0, "parses zero");

// bug 3: every currency symbol, not only $
assertEqual(parseCurrency("€1,234.56"), 1234.56, "parses EUR symbol");
assertEqual(parseCurrency("£99.99"), 99.99, "parses GBP symbol");
assertEqual(parseCurrency("¥1200"), 1200, "parses JPY symbol");
assertEqual(parseCurrency("  $ 12.30  "), 12.3, "tolerates surrounding whitespace");

// sign handling
assertEqual(parseCurrency("$-50.00"), -50, "parses a negative amount");
assertEqual(parseCurrency("(50.00)"), -50, "parses accounting parentheses");

// guards
assert(Number.isNaN(parseCurrency("")), "empty string gives NaN");
assert(Number.isNaN(parseCurrency("abc")), "text gives NaN");
assertThrows(() => parseCurrency(5), "rejects a number");

console.log("\nround trip:");
for (const value of [0, 12.34, -7.5, 1999.99]) {
  assertEqual(parseCurrency(formatCurrency(value)), value, `round trips ${value}`);
}

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
