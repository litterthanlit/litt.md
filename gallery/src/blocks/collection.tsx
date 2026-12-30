/**
 * Collection: a store's products as a grid, for a shop's front page or a category. A block: a whole page built from
 * the Matter UI parts, to copy and make your own. Swap the products at the top for yours (or for the ones the shopify
 * item's toProduct maps from a collection); the layout stays.
 *
 * The title and the count as one line in two inks, the cart at the end. A filter row: what to show as a Segmented
 * control and the order as a Select, left-aligned (R9). Then the grid: two across on a phone, then as many 14rem
 * columns as fit, every cover one shape. Each card is one link to its product, with no buy button, so the page has no
 * accent fill until the cart is open (R6). A sale strikes the old price through; a print with nothing in stock keeps
 * its card and says Sold out. A filter with nothing in it says so and offers the way back. Nothing moves until
 * someone moves it; opening the cart is the page's one expressive moment.
 *
 * Under Matte it is a wall of its own (worlds/matte/collection.tsx): the count in words, one line under it, a quiet
 * menu with what to show and the order, and framed prints with their names and prices. A product passed to it under
 * Matte gives the art alone as its first picture; the frame is drawn around it.
 */
import { useId, useState } from "react";
import { Button } from "@/components/button";
import { Cart, CartButton, useCartState } from "@/components/cart";
import { type Money } from "@/components/price";
import { ProductCard, ProductGrid, isSoldOut, priceRange, type Product } from "@/components/product-card";
import { Segmented } from "@/components/segmented";
import { Select } from "@/components/select";
import { Empty } from "@/components/states";
import { toast } from "@/components/toast";
import { Heading } from "@/components/framed";
import { byWorld, useMaterial } from "@/motion";
import { CollectionMatteBody } from "@/worlds/matte/collection";

/* ----------------------------------------------------------------- data */

/* Drawn stand-ins for a store's pictures of its prints: a sun low over the ground, on a mat, in a frame. SVGs, so
   the page fetches nothing; named colors for the art, because it is a picture, not the interface. Replace each
   product's images with yours. */
type Scene = { sky: string; glow: string; ground: string; core: string; rim: string };
/** The frame's edge in the drawing, so a white frame keeps its shape on a pale ground. */
const EDGE = "black";

const art = (s: Scene) =>
    `<defs><linearGradient id='s' x2='0' y2='1'><stop offset='0' stop-color='${s.sky}'/><stop offset='.68' stop-color='${s.glow}'/></linearGradient>` +
    `<radialGradient id='o' cx='.42' cy='.38' r='.7'><stop offset='0' stop-color='${s.core}'/><stop offset='1' stop-color='${s.rim}'/></radialGradient>` +
    `<filter id='g' x='0' y='0' width='1' height='1'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .14 0'/></filter></defs>` +
    `<rect width='400' height='500' fill='url(#s)'/><rect y='340' width='400' height='160' fill='${s.ground}'/>` +
    `<circle cx='200' cy='300' r='92' fill='url(#o)'/><rect width='400' height='500' filter='url(#g)'/>`;
const svg = (body: string, w: number, h: number, box: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='${box}'>${body}</svg>`)}`;

const framed = (s: Scene, wood: string) =>
  svg(
    `<rect x='130' y='130' width='540' height='675' fill='${wood}' stroke='${EDGE}' stroke-opacity='.12'/>` +
    `<rect x='154' y='154' width='492' height='627' fill='whitesmoke'/>` +
    `<g transform='translate(194 194) scale(1.03)'>${art(s)}</g>`,
    800, 1000, "0 0 800 1000",
  );

const OAK = "#c9a57d"; // matter-allow: user data, a frame's color
const eur = (amount: number): Money => ({ amount, currencyCode: "EUR" });

type Mood = "warm" | "cool";
/** A product as this page takes it: `mood` puts it under Warm or Cool, which show only when a product has one. */
export type CollectionProduct = Product & { mood?: Mood };

/** One print in three sizes. `from` is the A3's price; `sale` takes a share off; `out` sells every size out. */
function print(id: string, title: string, mood: Mood, scene: Scene, from: number, { sale = 0, out = false } = {}): CollectionProduct & { scene: Scene } {
  const sizes = [
    { value: "A3", price: from },
    { value: "A2", price: from + 45 },
    { value: "A1", price: from + 115 },
  ];
  return {
    id,
    handle: id,
    title,
    mood,
    scene,
    images: [{ src: framed(scene, OAK), alt: `${title}, framed in oak on a white mat`, width: 800, height: 1000 }],
    options: [{ name: "Size", values: sizes.map((s) => ({ value: s.value })) }],
    variants: sizes.map((s) => ({
      id: `${id}-${s.value}`.toLowerCase(),
      title: s.value,
      available: !out,
      price: eur(sale ? Math.round(s.price * (1 - sale)) : s.price),
      compareAt: sale ? eur(s.price) : null,
      options: { Size: s.value },
    })),
  };
}

/** The collection, in the store's own order. Load yours. Only the drawn samples have a scene. */
const PRODUCTS: (CollectionProduct & { scene?: Scene })[] = [
  print("red-sun", "Red sun", "warm", { sky: "sienna", glow: "mistyrose", ground: "linen", core: "pink", rim: "orangered" }, 100),
  print("blue-hour", "Blue hour", "cool", { sky: "midnightblue", glow: "steelblue", ground: "lightsteelblue", core: "darkorange", rim: "cornflowerblue" }, 100),
  print("pale-moon", "Pale moon", "cool", { sky: "slategray", glow: "lavender", ground: "gainsboro", core: "white", rim: "lightgray" }, 120),
  print("dusk", "Dusk", "warm", { sky: "darkslateblue", glow: "lightsalmon", ground: "dimgray", core: "gold", rim: "coral" }, 100, { sale: 0.2 }),
  print("noon", "Noon", "warm", { sky: "skyblue", glow: "aliceblue", ground: "tan", core: "lightyellow", rim: "khaki" }, 140),
  print("eclipse", "Eclipse", "cool", { sky: "black", glow: "darkslategray", ground: "dimgray", core: "black", rim: "goldenrod" }, 180, { out: true }),
  print("tide-moon", "Tide moon", "cool", { sky: "teal", glow: "paleturquoise", ground: "cadetblue", core: "white", rim: "aquamarine" }, 120),
  print("ember", "Ember", "warm", { sky: "maroon", glow: "indianred", ground: "rosybrown", core: "yellow", rim: "red" }, 100),
];

/** The same prints where the page draws the frame itself: the art alone. */
export const PRINTS_ALONE: CollectionProduct[] = PRODUCTS.map((p) =>
  p.scene ? { ...p, images: [{ src: svg(art(p.scene), 800, 800, "0 60 400 400"), alt: p.title, width: 800, height: 800 }] } : p,
);

const SHOW = [
  { value: "all", label: "All" },
  { value: "warm", label: "Warm" },
  { value: "cool", label: "Cool" },
  { value: "stock", label: "In stock" },
];
const ORDER = [
  { value: "featured", label: "Featured" },
  { value: "low", label: "Price, low to high" },
  { value: "high", label: "Price, high to low" },
];

const lowest = (p: Product) => Number(priceRange(p).min.amount);
export const FREE_SHIPPING = eur(250);

/* ----------------------------------------------------------------- what is shown */

/** What to show, in what order, and the cart. A store that filters on its server does it here. */
export function useCollection(products: CollectionProduct[]) {
  const cart = useCartState();
  const [cartOpen, setCartOpen] = useState(false);
  const [show, setShow] = useState("all");
  const [order, setOrder] = useState("featured");

  const shows = SHOW.filter((s) => s.value === "all" || s.value === "stock" || products.some((p) => p.mood === s.value));
  const shown = products.filter((p) => (show === "all" ? true : show === "stock" ? !isSoldOut(p) : p.mood === show));
  if (order !== "featured") shown.sort((a, b) => (order === "low" ? lowest(a) - lowest(b) : lowest(b) - lowest(a)));

  /* The cart in memory has no checkout page to go to, so a press says where it would. A store's cart brings checkoutUrl. */
  const checkout = cart.checkoutUrl ? undefined : () => void toast({ mark: "working", message: "Off to checkout" });
  return { cart, checkout, cartOpen, setCartOpen, show, setShow, order, setOrder, shows, orders: ORDER, shown };
}

/* ----------------------------------------------------------------- the page */

function CollectionGrid({ products = PRODUCTS }: { products?: CollectionProduct[] }) {
  const titleId = useId();
  const { cart, checkout, cartOpen, setCartOpen, show, setShow, order, setOrder, shows, shown } = useCollection(products);

  return (
    <section aria-labelledby={titleId} className="@container mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        {/* The title and its count as one line in two inks; the h1 stays the name alone. */}
        <div className="flex min-w-0 flex-[1_1_8rem] flex-wrap items-baseline gap-x-2 text-h1 text-[length:min(var(--type-h1-size),11vw)]! in-[[data-material=device]]:[--type-h1-size:1.5rem] sm:in-[[data-material=device]]:[--type-h1-size:var(--type-figure-size)] in-[[data-material=device]]:leading-tight">
          <Heading level={1} id={titleId} className="text-fg">
            Prints
          </Heading>
          <p className="font-normal text-fg-muted">
            {shown.length} {shown.length === 1 ? "print" : "prints"}, made to order.
          </p>
        </div>
        <CartButton count={cart.count} onClick={() => setCartOpen(true)} />
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Show" options={shows} value={show} onValueChange={setShow} />
        <div className="w-48 max-w-full">
          <Select aria-label="Order" options={ORDER} value={order} onValueChange={setOrder} />
        </div>
      </div>

      {shown.length ? (
        <ProductGrid label="Prints">
          {shown.map((p) => (
            <ProductCard key={p.id} product={p} href={`/products/${p.handle}`} />
          ))}
        </ProductGrid>
      ) : (
        <Empty title="Nothing here yet" action={<Button onClick={() => setShow("all")}>Show all prints</Button>}>
          No prints match that filter.
        </Empty>
      )}

      <Cart open={cartOpen} onOpenChange={setCartOpen} cart={cart} onCheckout={checkout} freeShippingAt={FREE_SHIPPING} />
    </section>
  );
}

export type CollectionProps = {
  /** The products to show, such as the ones the shopify item's toProduct maps. The sample prints by default. */
  products?: CollectionProduct[];
};

/** A store's prints: the grid of cards, or under Matte the wall of frames. */
export function Collection({ products }: CollectionProps) {
  const Body = byWorld(useMaterial(), { press: CollectionGrid, matte: CollectionMatteBody });
  return <Body products={products} />;
}
