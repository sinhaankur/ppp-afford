// Money + number formatting helpers.

export function formatMoney(amount: number, currency: string, locale = "en-US"): string {
  if (!isFinite(amount)) return "—";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
  } catch {
    // Unknown currency code — fall back to a plain grouped number.
    return Math.round(amount).toLocaleString(locale);
  }
}

export function formatCompact(amount: number, currency: string): string {
  if (!isFinite(amount)) return "—";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(amount);
  } catch {
    return Math.round(amount).toLocaleString("en-US");
  }
}

export function formatIntlDollars(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}
