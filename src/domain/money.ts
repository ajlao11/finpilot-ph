export function money(cents: number): string {
  return (
    "₱" +
    (cents / 100).toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}
/** Parse exactly two decimal places; do not silently accept malformed money. */
export function parseMoney(input: string): number | null {
  const clean = input.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const [whole, fractional = ""] = clean.split(".");
  const cents = Number(whole) * 100 + Number(fractional.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents >= 0 && cents <= 1_000_000_000_000
    ? cents
    : null;
}
export function moneyInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
export function percentInput(bps: number): string {
  return (bps / 100).toFixed(2);
}
export function parseRate(input: string): number | null {
  const n = parseMoney(input);
  return n !== null && n <= 10000 ? n : null;
}
export function localDate(d?: Date): string {
  if (!d) return new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function currentMonth(): string {
  return localDate().slice(0, 7);
}
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  return localDate(new Date(y, m - 1 + delta, 1)).slice(0, 7);
}
export function dateValid(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  return localDate(new Date(y, m - 1, d)) === s;
}
export function billDate(month: string, day: number): string {
  const [y, m] = month.split("-").map(Number);
  return (
    month +
    "-" +
    String(Math.min(day, new Date(y, m, 0).getDate())).padStart(2, "0")
  );
}
export function id(): string {
  return (
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 11)
  );
}
