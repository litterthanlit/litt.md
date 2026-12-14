/** Each world's scenes load on demand, once: a system page needs its own, the Systems page every cover. */
import type { Material } from "../look";
import type { SystemScenes } from "./scene";

const LOADERS: Record<Material, () => Promise<SystemScenes>> = {
  press: () => import("./press").then((m) => m.press),
  flat: () => import("./flat").then((m) => m.flat),
  device: () => import("./device").then((m) => m.device),
  plain: () => import("./plain").then((m) => m.plain),
  rack: () => import("./rack").then((m) => m.rack),
  heat: () => import("./heat").then((m) => m.heat),
  quiet: () => import("./quiet").then((m) => m.quiet),
  calm: () => import("./calm").then((m) => m.calm),
};

const loaded = new Map<Material, Promise<SystemScenes>>();

/** The world's scenes, one promise per world for the life of the page, so React's use() can read it. */
export function scenesOf(material: Material): Promise<SystemScenes> {
  let p = loaded.get(material);
  if (!p) loaded.set(material, (p = LOADERS[material]()));
  return p;
}

export type { Scene, SystemScenes } from "./scene";
