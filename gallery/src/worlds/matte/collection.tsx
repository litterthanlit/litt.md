/**
 * Collection, the Matte body: the prints on a wall.
 *
 * - The count in words is the heading, and it follows the filter. One line sits under it.
 * - "Everything" opens one menu with what to show and the order. "Cart" is beside it. On a phone the two sit on their
 *   own line over the title.
 * - Each print is one link: its frame, then its name and price. A sale says the old price struck through, and a print
 *   with nothing in stock says Sold out. No cards, no buttons to buy.
 *
 * Nothing animates on opening or on a change. The prints, the filter and the order are the block's (blocks/collection.tsx).
 */
import { useId, useRef, useState } from "react";
import { FREE_SHIPPING, PRINTS_ALONE, useCollection, type CollectionProduct } from "@/blocks/collection";
import { Button } from "@/components/button";
import { Cart, CartButton } from "@/components/cart";
import { Heading } from "@/components/framed";
import { ChevronDownIcon } from "@/components/icons";
import { Media } from "@/components/media";
import { Menu, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuSeparator } from "@/components/menu";
import { formatMoney, savingOf } from "@/components/price";
import { frameColor, priceRange, PrintFrame, squareSizes } from "@/components/product-card";
import { Empty } from "@/components/states";
import { inWords, sentence } from "@/motion/words";

const counted = (n: number, kind = "") => `${sentence(inWords(n))} ${kind}${n === 1 ? "print" : "prints"}`;
/** What a choice left, with the filter's name: "Four cool prints shown." */
const said = (n: number, show: string) =>
  show === "stock" ? `${counted(n)} in stock shown.` : `${counted(n, show === "all" ? "" : `${show} `)} shown.`;

export function CollectionMatteBody({ products = PRINTS_ALONE }: { products?: CollectionProduct[] }) {
  const titleId = useId();
  const { cart, checkout, cartOpen, setCartOpen, show, setShow, order, setOrder, shows, orders, shown } = useCollection(products);
  /* The heading is said again only after a choice, not when the page arrives. */
  const [chose, setChose] = useState(false);
  const root = useRef<HTMLElement>(null);
  const showAll = () => {
    /* The button leaves with the empty state, so focus goes to the menu that filtered. */
    root.current?.querySelector<HTMLElement>("[data-filter]")?.focus();
    setShow("all");
    setChose(true);
  };
  const chosen = show === "all" ? "Everything" : shows.find((s) => s.value === show)!.label;

  return (
    <section ref={root} data-body="matte" aria-labelledby={titleId} className="@container mx-auto w-full max-w-6xl min-w-0">
      <header className="mb-9 grid min-w-0 @max-[36rem]:-mt-3 @min-[52rem]:mb-14 grid-cols-[minmax(0,1fr)] gap-y-4 @min-[36rem]:grid-cols-[minmax(0,1fr)_auto] @min-[36rem]:items-end @min-[36rem]:gap-x-6">
        <div className="grid min-w-0 gap-2">
          <Heading level={1} id={titleId} className="text-figure-lg text-[length:min(2.5rem,15cqi)]! leading-[1.05]! tracking-[-0.035em]! text-fg [overflow-wrap:anywhere] @min-[36rem]:text-[length:3.5rem]!">
            {counted(shown.length)}
          </Heading>
          <p className="text-body text-fg-muted">Made to order, framed by hand.</p>
        </div>
        <div className="order-first flex flex-wrap items-center justify-end gap-x-1 @min-[36rem]:order-none @min-[36rem]:-mb-2">
          <Menu
            trigger={
              <Button variant="ghost" data-filter="" aria-label={`${chosen}, filter and sort`} className="-ms-4 me-auto text-fg-muted @min-[36rem]:ms-0 @min-[36rem]:me-0">
                {chosen}
                <ChevronDownIcon />
              </Button>
            }
          >
            <MenuLabel>Show</MenuLabel>
            <MenuRadioGroup
              value={show}
              onValueChange={(value) => {
                setShow(value);
                setChose(true);
              }}
            >
              {shows.map((s) => (
                <MenuRadioItem key={s.value} value={s.value}>
                  {s.value === "all" ? "Everything" : s.label}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
            <MenuSeparator />
            <MenuLabel>Order</MenuLabel>
            <MenuRadioGroup value={order} onValueChange={setOrder}>
              {orders.map((o) => (
                <MenuRadioItem key={o.value} value={o.value}>
                  {o.label}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </Menu>
          <CartButton word count={cart.count} onClick={() => setCartOpen(true)} />
        </div>
      </header>
      <p role="status" className="sr-only">
        {chose ? said(shown.length, show) : ""}
      </p>

      {shown.length ? (
        <ul aria-label="Prints" className="grid min-w-0 grid-cols-2 gap-x-5 gap-y-9 @min-[52rem]:grid-cols-4 @min-[52rem]:gap-x-10 @min-[52rem]:gap-y-14">
          {shown.map((p) => {
            const image = p.images[0];
            /* The price is of what can still be bought: "From" only where those differ. */
            const forSale = p.variants.filter((v) => v.available);
            const range = priceRange({ ...p, variants: forSale });
            const price = (range.varies ? "From " : "") + formatMoney(range.min);
            const was = range.compareAt && savingOf(range.min, range.compareAt) !== null ? formatMoney(range.compareAt) : null;
            const soldOut = !forSale.length;
            /* The words on screen, with "was" for the line through the old price. */
            const name = `${p.title}, ` + (soldOut ? "Sold out" : price + (was ? `, was ${was}` : ""));
            return (
              <li key={p.id} className="min-w-0">
                <a
                  href={`/products/${p.handle}`}
                  aria-label={name}
                  className="matter-press grid min-w-0 gap-5 rounded-control [-webkit-tap-highlight-color:transparent] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
                >
                  <PrintFrame color={frameColor(p)} className="shadow-(--matte-pop-shadow)">
                    {image ? (
                      <Media src={image.src} srcSet={image.srcSet} sizes={squareSizes(image, 192, 33)} alt="" width={image.width} height={image.height} ratio="1/1" radius="none" />
                    ) : (
                      <span className="block aspect-square" />
                    )}
                  </PrintFrame>
                  <span className="flex min-w-0 flex-col text-body [overflow-wrap:anywhere] @min-[52rem]:flex-row @min-[52rem]:flex-wrap @min-[52rem]:justify-between @min-[52rem]:gap-x-3">
                    <span className="font-title text-fg">{p.title}</span>
                    <span className="flex flex-wrap gap-x-2 text-fg-muted tabular-nums">
                      {soldOut ? (
                        "Sold out"
                      ) : (
                        <>
                          {/* An amount never breaks inside itself; the old one goes under. */}
                          <span className="whitespace-nowrap">{price}</span>
                          {was && <s className="whitespace-nowrap">{was}</s>}
                        </>
                      )}
                    </span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty title="Nothing here yet" action={<Button onClick={showAll}>Show all prints</Button>}>
          No prints match that filter.
        </Empty>
      )}

      <Cart open={cartOpen} onOpenChange={setCartOpen} cart={cart} onCheckout={checkout} freeShippingAt={FREE_SHIPPING} />
    </section>
  );
}
