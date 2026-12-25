/**
 * Card, Plain's body (proposals/plain.md): no box. The cover, then the words under it, parted from the next card by space.
 *
 * - A linked card's title is ink over a thin grey line, as every link on a Plain page is, and the line comes to the ink
 *   under the pointer.
 * - The parts, the stretched link and the focus ring round the whole card are card.tsx's.
 */
export const cardPlainLook = {
  card: "",
  cover: "",
  link: "text-fg underline decoration-1 decoration-(--underline) underline-offset-[0.3em] hover:decoration-current",
  lit: "",
};
