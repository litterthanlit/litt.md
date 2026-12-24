/**
 * Product, the Matte body: the print on the wall.
 *
 * - The loud thing is the framed print. Press it for the lightbox, which holds every picture of the product. The frame
 *   takes the colour of the frame picked.
 * - Over it, "Prints" leads back and "Cart" opens the cart; both are quiet words.
 * - Beside it (under it on a phone): the name, the price in one sentence, the sizes and the frame colours with no
 *   labels on screen (each group is still named), one full-width Add to cart, and one quiet disclosure for the rest.
 * - No quantity: a second one is added by pressing again, and the amount is changed in the cart.
 *
 * Nothing animates on opening. The product, the picks and the cart are the block's (blocks/product.tsx).
 */
import { useId, useState } from "react";
import { ART_ALONE, FREE_SHIPPING, moreAbout, PRINTS, useProduct } from "@/blocks/product";
import { AddToCart, Cart, CartButton } from "@/components/cart";
import { Heading } from "@/components/framed";
import { ChevronDownIcon } from "@/components/icons";
import { Lightbox } from "@/components/lightbox";
import { Media } from "@/components/media";
import { OptionPicker } from "@/components/option-picker";
import { formatMoney, savingOf } from "@/components/price";
import { frameColor, optionsFor, PrintFrame, squareSizes, type Product } from "@/components/product-card";

const quiet =
  "matter-press matter-target relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control text-body text-fg-muted [-webkit-tap-highlight-color:transparent] hover:text-fg " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

export function ProductMatteBody({ product = ART_ALONE }: { product?: Product }) {
  const { cart, checkout, cartOpen, setCartOpen, picks, setPicks, open, setOpen, variant, images, add } = useProduct(product);
  const [more, setMore] = useState(false);
  const panel = useId();
  const art = images[0];
  const was = variant && savingOf(variant.price, variant.compareAt) !== null ? variant.compareAt : null;
  const soldOut = variant ? !variant.available : false;

  return (
    <article data-body="matte" className="@container mx-auto w-full max-w-6xl min-w-0">
      {/* The two words are 44px tall to press and sit as lines of text. */}
      <div className="-mt-3 mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 @min-[52rem]:mb-1">
        <a href={PRINTS.href} className={quiet + " min-w-11"}>
          {PRINTS.label}
        </a>
        <CartButton word count={cart.count} onClick={() => setCartOpen(true)} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-10 @min-[52rem]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] @min-[52rem]:gap-24">
        <PrintFrame color={frameColor(product, picks)} className="mx-auto max-w-[min(30rem,100%)] shadow-(--matte-pop-shadow) @max-[30rem]:w-[76%]">
          {art ? (
            <Media
              src={art.src}
              srcSet={art.srcSet}
              sizes={squareSizes(art, 356, 52)}
              alt={art.alt}
              width={art.width}
              height={art.height}
              ratio="1/1"
              radius="none"
              priority
              onOpen={() => setOpen(0)}
            />
          ) : (
            /* No picture yet: the mat, with nothing to open. */
            <span className="block aspect-square" />
          )}
        </PrintFrame>

        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-9">
          <header className="grid min-w-0 gap-2">
            <Heading level={1} className="text-figure-lg text-[length:min(2.5rem,15cqi)]! leading-[1.05]! tracking-[-0.035em]! text-fg [overflow-wrap:anywhere] @min-[36rem]:text-[length:3.5rem]!">
              {product.title}
            </Heading>
            {/* Said again when a pick changes it. */}
            <p role="status" className="text-body text-fg-muted">
              {variant ? `${formatMoney(variant.price)}, made to order.` : "Made to order."}
              {was && ` Was ${formatMoney(was)}.`}
              {soldOut && <span className="sr-only"> Sold out as picked.</span>}
            </p>
          </header>

          {product.options.length > 0 && (
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-6">
              {optionsFor(product, picks).map((option) => (
                /* The picker's own line of words is left to screen readers: the group keeps its name. */
                <OptionPicker
                  key={option.name}
                  name={option.name}
                  values={option.values}
                  value={picks[option.name]}
                  onValueChange={(value) => setPicks({ ...picks, [option.name]: value })}
                  className="max-w-full [&>legend]:sr-only [&>p]:sr-only"
                />
              ))}
            </div>
          )}

          <AddToCart size="lg" onAdd={() => add()} soldOut={soldOut} disabled={!variant} />

          <div className="grid min-w-0 justify-items-start gap-6">
            <button type="button" aria-expanded={more} aria-controls={more ? panel : undefined} onClick={() => setMore(!more)} className={quiet + " -my-3 min-w-0 text-start"}>
              Paper, printing and shipping
              <ChevronDownIcon className={"size-4 shrink-0 " + (more ? "rotate-180" : "")} />
            </button>
            {more && (
              <div id={panel} className="grid gap-5 [overflow-wrap:anywhere]">
                {moreAbout(product).map((part) => (
                  <div key={part.title} className="grid gap-1">
                    <Heading level={2} className="text-body font-title text-fg">
                      {part.title}
                    </Heading>
                    <p className="max-w-(--measure) text-body text-fg-muted">{part.body}</p>
                  </div>
                ))}
                {product.vendor && <p className="text-small text-fg-muted">By {product.vendor}.</p>}
              </div>
            )}
          </div>
        </div>
      </div>

      <Lightbox label={product.title} items={images} index={open} onIndexChange={setOpen} />
      <Cart open={cartOpen} onOpenChange={setCartOpen} cart={cart} onCheckout={checkout} freeShippingAt={FREE_SHIPPING} />
    </article>
  );
}
