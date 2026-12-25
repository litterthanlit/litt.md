import { Collection } from "@/blocks/collection";
import { PRINT_SHOP } from "../print-shop";
import { Toaster } from "@/components/toast";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "collection",
  title: "Collection",
  lede: "A store's products as a grid.",
  order: 30.99,
  group: "Blocks",
  verbs: ["select", "press", "open"],
  summary:
    "A store's products as a grid: the title and the count in two inks, the cart at the end, a filter row with what to show and the order, and product cards two across on a phone and in 14rem columns when wide. No buy buttons, so the page has no accent fill until the cart opens. A filter with nothing in it says so and offers the way back.",
  summaryByWorld: {
    matte: "A store's prints on a wall: the count in words as the title, one menu for what to show and the order, Cart beside it, and each print framed over its name and price, two across on a phone and four when wide. No buy buttons, so the page has no accent fill until the cart opens. A filter with nothing in it says so and offers the way back.",
  },
  tiers: ["instant", "responsive", "expressive"],
  block: "collection",
};

function DesktopDemo() {
  return (
    <Toaster>
      <AppFrame label="Collection, desktop">
        <Collection />
      </AppFrame>
    </Toaster>
  );
}

function PhoneDemo() {
  return (
    <Toaster>
      <AppFrame label="Collection, phone" phone>
        <Collection />
      </AppFrame>
    </Toaster>
  );
}

/* Matte draws the frame itself, so it is given the art: the gallery's own pictures. */
function DesktopPlates() {
  return (
    <Toaster>
      <AppFrame label="Collection, desktop">
        <Collection products={PRINT_SHOP} />
      </AppFrame>
    </Toaster>
  );
}

function PhonePlates() {
  return (
    <Toaster>
      <AppFrame label="Collection, phone" phone>
        <Collection products={PRINT_SHOP} />
      </AppFrame>
    </Toaster>
  );
}

export default function CollectionBlockPage() {
  return (
    <Page meta={meta}>
      <Stage
        title="Desktop"
        tier="responsive"
        size="lg"
        align="start"
        code="DesktopDemo"
        byWorld={{
          matte: {
            demo: <DesktopPlates />,
            caption: "Eight framed prints, four across. Everything opens what to show and the order, and the heading counts what is shown. Graphite is sold out. Each print is one link to its page.",
          },
        }}
        caption="Pick Warm or Cool and the grid shows those; In stock leaves Eclipse out. Order by price and the cards reorder at once. Hover a card and its fill steps once. Dusk is on sale, so its old price is struck through; Eclipse keeps its card and says Sold out."
      >
        <DesktopDemo />
      </Stage>

      <Stage
        title="On a phone"
        tier="responsive"
        size="lg"
        align="start"
        code="PhoneDemo"
        byWorld={{
          matte: {
            demo: <PhonePlates />,
            caption: "Two across, with the menu and Cart on their own line over the title.",
          },
        }}
        caption="Two cards across, every cover the same shape, so the rows stay even. The filter row wraps under the title, and the order's Select opens anchored under it."
      >
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
