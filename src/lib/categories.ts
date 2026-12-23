export const CATEGORIES = [
  "software",
  "ai_hosting",
  "people",
  "marketing",
  "travel",
  "office",
  "other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  software: "Software",
  ai_hosting: "AI and hosting",
  people: "People",
  marketing: "Marketing",
  travel: "Travel",
  office: "Office",
  other: "Other",
};
