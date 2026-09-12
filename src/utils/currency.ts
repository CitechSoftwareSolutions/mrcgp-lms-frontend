/**
 * Currency formatting utilities using standard ISO codes and Intl.NumberFormat
 */

export function formatCurrency(
  amount: number | string | null | undefined,
  currencyCode?: string | null,
  locale: string = "en-GB"
): string {
  if (amount === null || amount === undefined || amount === "") {
    return "—";
  }

  const numeric = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(numeric)) {
    return String(amount);
  }

  // Graceful handling for legacy rows where currency was not configured
  if (!currencyCode || !currencyCode.trim()) {
    return `${numeric.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (Currency not configured)`;
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode.trim().toUpperCase(),
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    // Fallback if an unsupported currency code is supplied
    return `${currencyCode.toUpperCase()} ${numeric.toFixed(2)}`;
  }
}
