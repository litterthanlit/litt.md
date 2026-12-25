import { ProductPage } from "@/blocks/product";
import { PRINT_ONE } from "../print-shop";
import { Toaster } from "@/components/toast";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "product",
  title: "Product",
  lede: "One product's page, for a store.",
  order: 30.98,
  group: "Blocks",
  verbs: ["select", "press", "open"],
  summary:
    "One product's page: the pictures in the wider column beside the details (a carousel of one and a peek on a phone), the title as the page's one 18px line, the price under it, the options, the quantity and Add to cart as the one accent fill, and the rest in an accordion. Picking a frame shows that frame's picture; a sold-out pick says so and Add to cart turns to Sold out. Adding says Added, rolls the cart's count and offers View cart in a toast.",
  summaryByWorld: {
    matte: "One print's page: the framed print beside its name, its price in one line, the sizes, the frame colours and one Add to cart, with paper, printing and shipping behind one quiet line. Picking a frame changes the frame round the print; a pick that is sold out turns Add to cart to Sold out. Cart says how many are in it.",
  },
  tiers: ["instant", "responsive", "expressive"],
  block: "product",
};

function DesktopDemo() {
  return (
    <Toaster>
      <AppFrame label="Product, desktop">
        <ProductPage />
      </AppFrame>
    </Toaster>
  );
}

function PhoneDemo() {
  return (
    <Toaster>
      <AppFrame label="Product, phone" phone>
        <ProductPage />
      </AppFrame>
    </Toaster>
  );
}

/* Matte draws the frame itself, so it is given the art: the gallery's own pictures. */
function DesktopPlates() {
  return (
    <Toaster>
      <AppFrame label="Product, desktop">
        <ProductPage product={PRINT_ONE} />
      </AppFrame>
    </Toaster>
  );
}

function PhonePlates() {
  return (
    <Toaster>
      <AppFrame label="Product, phone" phone>
        <ProductPage product={PRINT_ONE} />
      </AppFrame>
    </Toaster>
  );
}

export default function ProductBlockPage() {
  return (
    <Page meta={meta}>
      <Stage
        title="Desktop"
        tier="expressive"
        size="lg"
        align="start"
        code="DesktopDemo"
        byWorld={{
          matte: {
            demo: <DesktopPlates />,
            caption: "The framed print beside its name, price, sizes and frame colours. Pick a frame and the print's frame takes its colour. Pick A1 and Natural oak and Add to cart turns to Sold out. Press the print for the lightbox. Add to cart says Added, and Cart says how many are in it; change the amount there.",
          },
        }}
        caption="Pick a frame: the first picture swaps to that frame, fading in on the instant tier. Pick A1 and Walnut fades in the frame row, because it is sold out at that size; pick it anyway and the legend says so and Add to cart turns to Sold out. Press Add to cart: it says Added for two seconds, the bag's count rolls and a toast offers View cart. Press a picture for the lightbox."
      >
        <DesktopDemo />
      </Stage>

      <Stage
        title="On a phone"
        tier="expressive"
        size="lg"
        align="start"
        code="PhoneDemo"
        byWorld={{
          matte: {
            demo: <PhonePlates />,
            caption: "One column: the print, then its name, the choices and Add to cart. Paper, printing and shipping opens under it.",
          },
        }}
        caption="One column. The pictures are a carousel of one and a peek, moved by a swipe or its buttons. The details follow, with Add to cart the full width of the column. The cart rises as a bottom sheet."
      >
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
