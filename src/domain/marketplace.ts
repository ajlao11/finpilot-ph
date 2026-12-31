export type Product = {
  name: string;
  provider: string;
  type: "credit" | "wallet" | "bank";
  category?: string | null;
  status?: "active" | "unverified" | "legacy" | "discontinued";
  source: string;
  verified?: string | null;
  checked?: string | null;
  conditions: string;
} & Partial<Record<"annualFee" | "supplementaryFee" | "minimumIncome" | "foreignFeeBps" |
  "minimumBalance" | "baseRate" | "promoRate" | "balanceLimit", number | null>>
  & Partial<Record<"imageUrl" | "imageAlt" | "imageSource" | "applicationUrl" | "termsSource" | "benefitSource" | "network" | "tier" |
  "waiver" | "rewards" | "redemption" | "cashback" | "lounge" | "travel" | "insurance" |
  "installments" | "dining" | "shopping" | "eligibility" | "advantages" | "disadvantages" |
  "crediting" | "fees" | "depositInsurance" | "promotion" | "promoEnd", string | null>>;

export type Listing = { id: string; details: Product };
export const tabs = ["Credit Cards", "Savings/Wallets"] as const;
export const feeOptions = ["Any fee", "No annual fee", "Paid", "Unknown"] as const;
export const sorting = ["Provider", "Highest rate", "Lowest rate"] as const;
export const initialFilters = {
  search: "", provider: "All", category: "All", status: "All", fee: "Any fee",
  sort: "Provider", favorites: false
};

export function category(p: Product) {
  return p.category || (p.type === "wallet" ? "E-wallet" : "Other");
}

export function feeGroup(p: Product) {
  return p.annualFee == null ? "Unknown" : p.annualFee === 0 ? "No annual fee" : "Paid";
}

export function pageOf(rows: Listing[], filters: typeof initialFilters, favorites: string[], page: number) {
  const words = filters.search.trim().toLowerCase().split(/\s+/);
  const matches = rows.filter(({id,details:p}) => {
    const haystack = [p.provider, p.name, p.network, p.tier, category(p)].join(" ").toLowerCase();
    return words.every(w => haystack.includes(w)) &&
      (filters.provider === "All" || p.provider === filters.provider) &&
      (filters.category === "All" || category(p) === filters.category) &&
      (filters.status === "All" || (p.status ?? "unverified") === filters.status) &&
      (filters.fee === "Any fee" || feeGroup(p) === filters.fee) &&
      (!filters.favorites || favorites.includes(id));
  }).sort((a,b) => {
    const x = a.details, y = b.details;
    if (filters.sort !== "Provider") {
      if ((x.baseRate == null) !== (y.baseRate == null)) return x.baseRate == null ? 1 : -1;
      const diff = (x.baseRate ?? 0) - (y.baseRate ?? 0);
      if (diff) return filters.sort === "Highest rate" ? -diff : diff;
    }
    return x.provider.localeCompare(y.provider) || x.name.localeCompare(y.name) || a.id.localeCompare(b.id);
  });
  const size = 12;
  const pages = Math.max(1, Math.ceil(matches.length / size));
  const current = Math.max(1, Math.min(pages, page));
  return { total: matches.length, current, pages, items: matches.slice((current-1)*size, current*size) };
}

export function toggleItem(ids: string[], id: string, limit = Infinity) {
  if (ids.includes(id)) return ids.filter(item => item !== id);
  return ids.length < limit ? [...ids, id] : ids;
}

export function stale(p: Product, today: string) {
  return !p.verified || Date.parse(today) - Date.parse(p.verified) > 90 * 86400000;
}
