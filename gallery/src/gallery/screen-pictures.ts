/* The pictures the gallery hands the Projects and Case study blocks. They are the gallery's: the blocks ship none. */
import type { Photo } from "@/blocks/case-study";
import type { ProjectPictures } from "@/blocks/projects";
import {
  BLUE_HOUR_PAGE, BUDS_PAGE, DUSK_TIDE, DUSK_TIDE_PAGE, GRAPHITE, GRAPHITE_PAGE, OPEN_WATER, RED_SUN, RED_SUN_PAGE, SILK, SILK_PAGE, SPRIG, TIDE_WIDE_PAGE,
  type Plate,
} from "./plates";

/* Beside its project's name a thumbnail says nothing more, so it has no alt text. */
const thumb = ({ src, srcSet }: Plate) => ({ src, srcSet, alt: "" });

export const PROJECT_PICTURES: ProjectPictures = {
  halo: thumb(OPEN_WATER),
  northwind: thumb(RED_SUN),
  atlas: thumb(SILK),
  lumen: thumb(GRAPHITE),
  kassa: thumb(DUSK_TIDE),
  template: thumb(SPRIG),
};

const photo = ({ id, name, alt, src, srcSet, width, height }: Plate): Photo => ({ id, caption: name, alt, src, srcSet, width, height });

/* A case study's pictures fill its page, so they are the second set. */
export const CASE_PICTURES: Photo[] = [SILK_PAGE, GRAPHITE_PAGE, RED_SUN_PAGE, BUDS_PAGE, DUSK_TIDE_PAGE, TIDE_WIDE_PAGE, BLUE_HOUR_PAGE].map(photo);
