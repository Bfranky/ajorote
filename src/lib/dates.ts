export function addMonthsToIsoMonth(startMonth: string, offsetMonths: number): string {
  // startMonth is YYYY-MM or YYYY-MM-DD
  const [yearStr, monthStr] = startMonth.split("-");
  const year = Number.parseInt(yearStr, 10);
  const month = Number.parseInt(monthStr, 10) - 1;
  const d = new Date(Date.UTC(year, month + offsetMonths, 25));
  return d.toISOString().slice(0, 10);
}

export function formatMonthLabel(isoDate: string): string {
  const [yearStr, monthStr] = isoDate.split("-");
  const year = Number.parseInt(yearStr, 10);
  const month = Number.parseInt(monthStr, 10) - 1;
  const d = new Date(Date.UTC(year, month, 1));
  return new Intl.DateTimeFormat("en-NG", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function formatShortDate(isoDateTime: string): string {
  const d = new Date(isoDateTime);
  if (Number.isNaN(d.getTime())) return isoDateTime;
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(isoDateTime: string): string {
  const d = new Date(isoDateTime);
  if (Number.isNaN(d.getTime())) return isoDateTime;
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}
