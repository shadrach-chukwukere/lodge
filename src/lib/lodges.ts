import type { Lodge } from "@/components/browser";
import { PRICE_RANGES, type Filters } from "./filters";

type SearchLodge = Lodge & { amount: number; condition: string; thumbnail?: string };

const PAGE_SIZE = 12;
const AREAS = ["Umuchima, Owerri", "Eziobodo, Owerri", "Ihiagwa, Owerri"];
const NAMES = ["Palm View Lodge", "Green Court", "Royal Villa", "Unity Lodge"];
const VIDEO =
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4";

// Made-up sample data
const SAMPLE: SearchLodge[] = Array.from({ length: 36 }, (_, i) => {
  const photo = `https://picsum.photos/seed/lodge${i}/800/1400`;
  return {
    id: String(i + 1),
    name: `${NAMES[i % NAMES.length]} ${i + 1}`,
    location: AREAS[i % AREAS.length],
    price: `₦${150 + (i % 6) * 50},000/year`,
    amount: (150 + (i % 6) * 50) * 1000,
    condition: ["New", "Old", "Renovated"][Math.floor(i / 3) % 3],
    shortNote: "Self-contain with steady water.",
    description:
      "Tiled room with private bathroom and kitchen, borehole water and a fenced compound.",
    media:
      i % 4 === 3
        ? { type: "video", url: VIDEO }
        : { type: "image", urls: [photo, `https://picsum.photos/seed/room${i}/800/1400`] },
    thumbnail: photo,
    agent: { name: "Ada", avatar: "https://i.pravatar.cc/100", whatsapp: "2348012345678" },
    likes: 10 + i,
  };
});

// Replace the body of this function with your API call
export async function searchLodges(query: string, page: number, filters: Filters = {}) {
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w && !["lodge", "lodges", "in"].includes(w));
  const matches = SAMPLE.filter((l) => {
    const text = `${l.name} ${l.location}`.toLowerCase();
    const [min, max] = filters.price ? PRICE_RANGES[filters.price] : [0, Infinity];
    return (
      words.every((w) => text.includes(w)) &&
      l.amount >= min &&
      l.amount <= max &&
      (!filters.area || l.location.startsWith(filters.area)) &&
      (!filters.condition || l.condition === filters.condition)
    );
  });
  const start = page * PAGE_SIZE;
  return {
    items: matches.slice(start, start + PAGE_SIZE),
    hasMore: start + PAGE_SIZE < matches.length,
  };
}
