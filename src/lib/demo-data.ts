import type { Lodge } from "@/components/browser";

const photo = (seed: string) => `https://picsum.photos/seed/${seed}/800/1400`;

const VIDEO =
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4";

const DATA = [
  ["Palm View Lodge", "Umuchima, Owerri", 180000, "New", "video"],
  ["Green Court", "Eziobodo, Owerri", 250000, "Renovated", "image"],
  ["Royal Villa", "Ihiagwa, Owerri", 400000, "New", "image"],
  ["Unity Lodge", "Umuchima, Owerri", 150000, "Old", "video"],
  ["Peace Haven", "Eziobodo, Owerri", 320000, "Renovated", "image"],
  ["Crystal Court", "Ihiagwa, Owerri", 280000, "New", "video"],
] as const;

type DemoLodge = Lodge & {
  amount: number;
  condition: string;
  thumbnail: string;
};

export const DEMO_SAVED: DemoLodge[] = DATA.map(
  ([name, location, amount, condition, type], i): DemoLodge => ({
    id: `demo-${i + 1}`,
    name,
    location,
    amount,
    condition,
    price: `₦${amount.toLocaleString()}/year`,
    shortNote: "Self-contain with steady water.",
    description:
      "Tiled room with private bathroom and kitchen, borehole water and a fenced compound.",
    thumbnail: photo(`saved${i}`),
    media:
      type === "video"
        ? { type: "video", url: VIDEO }
        : { type: "image", urls: [photo(`saved${i}`), photo(`inside${i}`)] },
    agent: {
      name: "Ada",
      avatar: "https://i.pravatar.cc/100",
      whatsapp: "2348012345678",
    },
    likes: 20 + i * 7,
  }),
);
