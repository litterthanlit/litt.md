/* The pictures the gallery hands the Projects and Case study blocks. They are the gallery's: the blocks ship none. */
import type { Photo } from "@/blocks/case-study";
import type { ProjectPictures } from "@/blocks/projects";
import { BUDS, DUSK_TIDE, GRAPHITE, OPEN_WATER, RED_SUN, SILK, SPRIG, type Plate } from "./plates";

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

export const CASE_PICTURES: Photo[] = [SILK, GRAPHITE, BUDS].map(photo);
