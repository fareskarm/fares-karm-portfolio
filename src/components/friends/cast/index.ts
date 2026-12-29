import type { FriendId } from "@/content/friends";
import type { Make } from "../rig";

/** Each character is its own file, fetched only when it is the one that shows. */
export const CAST: Record<FriendId, () => Promise<{ default: Make }>> = {
  worm: () => import("./worm"),
  horse: () => import("./horse"),
  client: () => import("./client"),
  pen: () => import("./pen"),
  hood: () => import("./hood"),
  chameleon: () => import("./chameleon"),
  clapper: () => import("./clapper"),
  camera: () => import("./camera"),
};
