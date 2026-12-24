/* The studio's prints as the store blocks take them, with the gallery's own pictures (plates.ts). The blocks ship with
   drawn art, because an install has no plates; Matte's pages and previews here pass these instead. */
import type { CollectionProduct } from "@/blocks/collection";
import type { Money } from "@/components/price";
import type { Product, ProductImage } from "@/components/product-card";
import { BLUE_HOUR, BUDS, DUSK_TIDE, GRAPHITE, OPEN_WATER, RED_SUN, SILK, SPRIG, type Plate } from "./plates";

const eur = (amount: number): Money => ({ amount, currencyCode: "EUR" });
const picture = ({ src, srcSet, alt, width, height }: Plate): ProductImage => ({ src, srcSet, alt, width, height });

/* Blue hour is finely dithered, and its full size draws a lattice when it is scaled down to a frame. Its widths are
   said as larger than they are, so a frame takes the half size and only a full-screen view takes the full one. */
const blueHour: ProductImage = { ...picture(BLUE_HOUR), src: BLUE_HOUR.src.replace("-1080", "-540"), srcSet: BLUE_HOUR.srcSet.replace("540w", "1440w").replace("1080w", "2880w") };

const SIZES = [
  { value: "A3", more: 0 },
  { value: "A2", more: 45 },
  { value: "A1", more: 115 },
];

function print(plate: Plate, title: string, from: number, mood: "warm" | "cool", out = false): CollectionProduct {
  return {
    id: plate.id,
    handle: plate.id,
    title,
    mood,
    images: [plate === BLUE_HOUR ? blueHour : picture(plate)],
    options: [{ name: "Size", values: SIZES.map(({ value }) => ({ value })) }],
    variants: SIZES.map(({ value, more }) => ({ id: `${plate.id}-${value}`.toLowerCase(), title: value, available: !out, price: eur(from + more), options: { Size: value } })),
  };
}

/** The collection's eight. */
export const PRINT_SHOP: CollectionProduct[] = [
  print(BLUE_HOUR, "Blue hour", 100, "cool"),
  print(OPEN_WATER, "Open water", 145, "cool"),
  print(BUDS, "Branch", 80, "cool"),
  print(DUSK_TIDE, "Dusk tide", 145, "warm"),
  print(RED_SUN, "Red sun", 100, "warm"),
  print(GRAPHITE, "Graphite", 120, "cool", true),
  print(SILK, "Silk", 120, "cool"),
  print(SPRIG, "Stem", 80, "warm"),
];

const FRAMES = [
  { value: "Black", color: "#1c1b1a" }, // matter-allow: user data, a frame's color
  { value: "Natural oak", color: "#c9a57d" }, // matter-allow: user data
  { value: "White", color: "#ffffff" }, // matter-allow: user data
];

/** The product page's one. A1 in oak is sold out. */
export const PRINT_ONE: Product = {
  id: "blue-hour",
  handle: "blue-hour",
  title: "Blue hour",
  description: "A sphere going from orange to blue, against a navy sky over a pale ground. Printed to order on 310 gsm cotton rag.",
  images: [blueHour],
  options: [
    { name: "Size", values: SIZES.map(({ value }) => ({ value })) },
    { name: "Frame", values: FRAMES.map((f) => ({ value: f.value, swatch: { color: f.color } })) },
  ],
  variants: SIZES.flatMap((s) =>
    FRAMES.map((f) => ({
      id: `blue-hour-${s.value}-${f.value}`.toLowerCase().replace(/\s+/g, "-"),
      title: `${s.value} / ${f.value}`,
      available: !(s.value === "A1" && f.value === "Natural oak"),
      price: eur(100 + s.more),
      options: { Size: s.value, Frame: f.value },
    })),
  ),
};
