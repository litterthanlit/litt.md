import type { AgentPicture } from "@/blocks/agent";

/** The picture on the Halo preview. It is the gallery's: the agent block ships none. */
export const HALO_PICTURE: AgentPicture = {
  src: "/plates/branch-1080.webp",
  srcSet: "/plates/branch-540.webp 540w, /plates/branch-1080.webp 1080w",
  width: 1080,
  height: 1350,
  /* The pale blue of the painting's sky. */
  ground: "rgb(169 200 227)", // matter-allow: color
  alt: "Two buds, one crimson and one peach, rising from teal strokes into a pale blue sky",
};
