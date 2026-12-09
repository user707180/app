/** ?page=abc, ?page=0 and a missing page all mean page 1. */
export function parsePage(raw: string | null): number {
  const value = Number(raw);
  return Number.isInteger(value) && value >= 1 ? value : 1;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    date,
  );
}

export function imageCountLabel(count: number): string {
  return count === 1 ? "1 image" : `${count} images`;
}
