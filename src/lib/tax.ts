/**
 * Canadian sales tax. HST provinces are charged a single combined rate.
 * Other provinces are charged 5% GST only; PST/QST are NOT included here.
 */
export interface ProvinceTax {
  code: string;
  name: string;
  /** Percent, e.g. 13 */
  rate: number;
  label: "HST" | "GST";
}

export const PROVINCES: ProvinceTax[] = [
  { code: "AB", name: "Alberta", rate: 5, label: "GST" },
  { code: "BC", name: "British Columbia", rate: 5, label: "GST" },
  { code: "MB", name: "Manitoba", rate: 5, label: "GST" },
  { code: "NB", name: "New Brunswick", rate: 15, label: "HST" },
  { code: "NL", name: "Newfoundland and Labrador", rate: 15, label: "HST" },
  { code: "NS", name: "Nova Scotia", rate: 14, label: "HST" },
  { code: "NT", name: "Northwest Territories", rate: 5, label: "GST" },
  { code: "NU", name: "Nunavut", rate: 5, label: "GST" },
  { code: "ON", name: "Ontario", rate: 13, label: "HST" },
  { code: "PE", name: "Prince Edward Island", rate: 15, label: "HST" },
  { code: "QC", name: "Quebec", rate: 5, label: "GST" },
  { code: "SK", name: "Saskatchewan", rate: 5, label: "GST" },
  { code: "YT", name: "Yukon", rate: 5, label: "GST" },
];

export function findProvince(input?: string | null): ProvinceTax | undefined {
  const v = (input || "").trim().toLowerCase();
  if (!v) return undefined;
  return PROVINCES.find(
    (p) => p.code.toLowerCase() === v || p.name.toLowerCase() === v
  );
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateTax(
  taxableAmount: number,
  province?: string | null
): { tax: number; rate: number; label: string } {
  const p = findProvince(province);
  if (!p) return { tax: 0, rate: 0, label: "Tax" };
  return {
    tax: round2((Math.max(0, taxableAmount) * p.rate) / 100),
    rate: p.rate,
    label: p.label,
  };
}
