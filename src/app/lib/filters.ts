export type Filters = { price?: string; area?: string; condition?: string };

export const PRICE_RANGES: Record<string, [number, number]> = {
  "Under ₦200k": [0, 199999],
  "₦200k – ₦350k": [200000, 350000],
  "Above ₦350k": [350001, Infinity],
};

export const FILTER_OPTIONS: { key: keyof Filters; label: string; options: string[] }[] = [
  { key: "price", label: "Price", options: Object.keys(PRICE_RANGES) },
  { key: "area", label: "Location", options: ["Umuchima", "Eziobodo", "Ihiagwa"] },
  { key: "condition", label: "Condition", options: ["New", "Old", "Renovated"] },
];
