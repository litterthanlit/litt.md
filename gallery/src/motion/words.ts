/**
 * Counts in words (taste/anatomies.md): a count is said inside a sentence ("Three of seven done", "Four chosen"),
 * never as a digit badge. One list, so every part agrees on where words stop and digits start.
 */
const ONES = [
  "no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
];

/** A count in words up to twenty, digits above: "three", "37". Nought is "no" ("no files"); pass "none" where it stands alone ("none of seven"). */
export const inWords = (n: number, nought = "no") => (n === 0 ? nought : (ONES[n] ?? String(n)));

/** The words with a capital, to start a sentence. */
export const sentence = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);
