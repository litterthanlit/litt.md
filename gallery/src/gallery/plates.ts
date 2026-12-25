/* Field studies: Nick's paintings, the pictures the gallery shows. Real images, so the pages load them as a site
   would: lazily, at the size the frame needs, fading in when they arrive.

   There are two sets with the same nine names. The first is what is sold, framed or shown small. The second (the
   `_PAGE` ones, looser and stronger) is for one picture that fills a page: the Case study and the Carousel. Two of them also stand among eight project
   covers (fixtures.ts), where the wide crop would cut the first set's moon and buds. The files
   are in gallery/public/plates, a full size and a half size of each, as WebP. */

export type Plate = {
  id: string;
  /** What the series calls it, for a caption or a slide's name. */
  name: string;
  /** What it shows, in a sentence. */
  alt: string;
  /** The full size. */
  src: string;
  /** The full and the half size, for the browser to pick from. */
  srcSet: string;
  width: number;
  height: number;
};

const BASE = `${import.meta.env.BASE_URL}plates/`;

function plate(id: string, name: string, alt: string, width: number, height: number): Plate {
  const half = Math.round(width / 2);
  return {
    id,
    name,
    alt,
    src: `${BASE}${id}-${width}.webp`,
    srcSet: `${BASE}${id}-${half}.webp ${half}w, ${BASE}${id}-${width}.webp ${width}w`,
    width,
    height,
  };
}

/** The same painting's looser version, under the same name. */
const page = ({ id, name, width, height }: Plate, alt: string): Plate => plate(`${id}-page`, name, alt, width, height);

/* 16:9, the series. */
export const OPEN_WATER = plate("open-water", "Open water", "A teal sea in loose strokes, one cream wave crossing it with a touch of coral", 1920, 1080);
export const DUSK_TIDE = plate("dusk-tide", "Dusk tide", "Waves of violet, blue and pink under a peach sky", 1920, 1080);
export const SILK = plate("silk", "Silk", "Soft strokes of lilac, blue and cream with a coral streak, over teal", 1920, 1080);
export const RED_SUN = plate("red-sun", "Red sun", "A red sun sinking behind a band of pink, above dark green waves", 1920, 1080);
export const SPRIG = plate("stem", "Sprig", "A spray of orange strokes rising out of green leaves, on pale green", 1920, 1080);
export const GRAPHITE = plate("graphite", "Graphite", "A grey ribbon of paint looped like a figure eight, and one orange dab, on cream", 1920, 1080);

/* Other shapes. */
export const BUDS = plate("branch", "Two buds", "Two buds, one crimson and one peach, rising from teal strokes into a pale blue sky", 1080, 1350);
export const TIDE_WIDE = plate("tide-wide", "Open water, wide", "A teal sea with one cream wave across it, as a panorama", 1500, 500);
export const BLUE_HOUR = plate("blue-hour", "Blue hour", "A crescent moon over an orange horizon and a deep blue sea", 1080, 1080);

/** The six 16:9 studies, in the order the series runs. */
export const SERIES: Plate[] = [OPEN_WATER, DUSK_TIDE, SILK, RED_SUN, SPRIG, GRAPHITE];

/* The second set. */
export const OPEN_WATER_PAGE = page(OPEN_WATER, "A burst of blue and turquoise strokes with a white streak and flecks of red");
export const DUSK_TIDE_PAGE = page(DUSK_TIDE, "Pink and coral strokes running up over deep violet and blue");
export const SILK_PAGE = page(SILK, "Slanting strokes of lilac, blue and white over teal, with a coral streak");
export const RED_SUN_PAGE = page(RED_SUN, "A burst of orange, pink and white strokes out of dark green");
export const SPRIG_PAGE = page(SPRIG, "A spray of rust and peach strokes out of dark green, on pale sage");
export const GRAPHITE_PAGE = page(GRAPHITE, "Charcoal strokes slanting across cream, with flecks of orange");
export const BUDS_PAGE = page(BUDS, "Two tall buds, one crimson and one cream, over strokes of teal");
export const TIDE_WIDE_PAGE = page(TIDE_WIDE, "A burst of blue and turquoise with a white streak, as a panorama");
export const BLUE_HOUR_PAGE = page(BLUE_HOUR, "An orange line of light across deep blue strokes");

/** The series from the second set, in the same order. */
export const SERIES_PAGE: Plate[] = [OPEN_WATER_PAGE, DUSK_TIDE_PAGE, SILK_PAGE, RED_SUN_PAGE, SPRIG_PAGE, GRAPHITE_PAGE];
