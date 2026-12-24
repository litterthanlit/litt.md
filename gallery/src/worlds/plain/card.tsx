/**
 * Card, Plain's body (proposals/plain.md): a square sheet of the page inside one hairline.
 *
 * - No fill anywhere: the cover is the white ground too, parted from the words by a second hairline.
 * - A linked card's title is an underlined link in the link color, as every link on a Plain page is, and its line
 *   thickens under the pointer. The card has no fill to move and nothing fades.
 * - The parts, the stretched link and the focus ring round the whole card are card.tsx's.
 */
export const cardPlainLook = {
  card: "",
  cover: "border-b border-line bg-canvas",
  link: "text-accent-text underline decoration-1 underline-offset-[0.25em] hover:decoration-[3px]",
  lit: "",
};
